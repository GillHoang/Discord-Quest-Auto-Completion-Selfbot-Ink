import React from 'react';
import { render } from 'ink';
import { GatewayDispatchEvents } from 'discord-api-types/v10';
import { ClientQuest } from './src/client';
import { stateManager } from './src/state';
import { App } from './src/ui';
import { fetchLatestBuildNumber } from './src/utils';
import { Constants } from './src/constants';

const AUTO_ACCEPT = true;
const POLL_INTERVAL = 60 * 1000; // 60 seconds

let currentUserId: string | null = null;
const completedQuestIds = new Set<string>();

// Render the ink app
const { unmount, waitUntilExit } = render(React.createElement(App));

// Handle graceful shutdown
process.on('SIGINT', () => {
	stateManager.info('Shutting down...');
	unmount();
	process.exit(0);
});

process.on('SIGTERM', () => {
	stateManager.info('Shutting down...');
	unmount();
	process.exit(0);
});

function sleep(ms: number) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
	// Fetch latest build number before connecting
	const buildNumber = await fetchLatestBuildNumber();
	Constants.setBuildNumber(buildNumber);

	const client = new ClientQuest(process.env.TOKEN!);

	client.once(GatewayDispatchEvents.Ready, async ({ data, api }) => {
		currentUserId = data.user.id;

		// Update UI state
		stateManager.setUser(data.user.username, data.user.id);
		stateManager.info(`Logged in as @${data.user.username}`);

		// Start polling loop
		let cycle = 0;
		while (true) {
			cycle++;
			stateManager.info(`── Quest scan #${cycle} ──`);

			try {
				await client.fetchQuests();
				const allQuests = client.questManager!.list();

				const enrolled = allQuests.filter((q) => q.isEnrolledQuest()).length;
				const completed = allQuests.filter((q) => q.isCompleted()).length;
				const valid = client.questManager!.filterQuestsValid();

				stateManager.info(
					`Total: ${allQuests.length} | Enrolled: ${enrolled} | Completed: ${completed} | Valid: ${valid.length}`,
				);
				stateManager.setLoading(false);

				// Auto-accept unaccepted quests
				if (AUTO_ACCEPT) {
					const unaccepted = valid.filter(
						(q) => !q.isEnrolledQuest() && !q.isCompleted(),
					);
					if (unaccepted.length > 0) {
						stateManager.info(
							`Found ${unaccepted.length} quest(s) to auto-accept...`,
						);
						for (const quest of unaccepted) {
							try {
								await client.questManager!.acceptQuest(quest.id);
								stateManager.success(
									`Enrolled in "${quest.config.messages.quest_name}"`,
								);
								await sleep(3000);
							} catch (error: any) {
								if (error?.status === 429) {
									const retryAfter = error.body?.retry_after ?? 5;
									stateManager.warning(
										`Rate limited, waiting ${retryAfter + 1}s...`,
									);
									await sleep((retryAfter + 1) * 1000);
								} else {
									stateManager.error(`Failed to enroll: ${error}`);
								}
							}
						}
						// Re-fetch quests after enrolling
						await client.fetchQuests();
					}
				}

				// Filter actionable quests
				const actionable = client
					.questManager!.filterQuestsValid()
					.filter(
						(q) =>
							q.isEnrolledQuest() &&
							!q.isCompleted() &&
							!completedQuestIds.has(q.id),
					);

				if (actionable.length > 0) {
					stateManager.info(`${actionable.length} quest(s) to complete:`);

					// Process quests
					await Promise.allSettled(
						actionable.map(async (quest) => {
							await client.questManager!.doingQuest(quest);
							completedQuestIds.add(quest.id);
						}),
					);

					stateManager.success('Quest operations completed!');
				} else {
					stateManager.info('No quests to complete at this time.');
				}
			} catch (error) {
				stateManager.error(`Error during quest scan: ${error}`);
			}

			stateManager.info(
				`Waiting ${POLL_INTERVAL / 1000}s before next scan...`,
			);
			await sleep(POLL_INTERVAL);
		}
	});

	client.connect();
}

main().catch((error) => {
	stateManager.error(`Fatal error: ${error}`);
	process.exit(1);
});
