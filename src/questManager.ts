import { ClientQuest } from './client';
import type { AllQuestsResponse, QuestTaskConfigType } from './interface';
import { Quest } from './quest';
import { stateManager, QuestType, QuestUIState } from './state';
import { Constants } from './constants';

export class QuestManager implements Iterable<Quest> {
	private readonly quests = new Map<string, Quest>();
	public readonly client: ClientQuest;
	constructor(client: ClientQuest, quests: Quest[] = []) {
		this.client = client;
		quests.forEach((quest) => this.quests.set(quest.id, quest));
	}

	static fromResponse(
		client: ClientQuest,
		response: AllQuestsResponse,
	): QuestManager {
		return new QuestManager(
			client,
			response.quests.map((quest) => Quest.create(quest)),
		);
	}

	[Symbol.iterator](): IterableIterator<Quest> {
		return this.quests.values();
	}

	get size(): number {
		return this.quests.size;
	}

	list(): Quest[] {
		return Array.from(this.quests.values());
	}

	get(id: string): Quest | undefined {
		return this.quests.get(id);
	}

	upsert(quest: Quest): void {
		this.quests.set(quest.id, quest);
	}

	remove(id: string): boolean {
		return this.quests.delete(id);
	}

	clear(): void {
		this.quests.clear();
	}

	getExpired(date: Date = new Date()): Quest[] {
		return this.list().filter((quest) => quest.isExpired(date));
	}

	getCompleted(): Quest[] {
		return this.list().filter((quest) => quest.isCompleted());
	}

	getClaimable(): Quest[] {
		return this.list().filter(
			(quest) => quest.isCompleted() && !quest.hasClaimedRewards(),
		);
	}

	hasQuest(id: string): boolean {
		return this.quests.has(id);
	}

	filterQuestsValid() {
		return this.list().filter(
			(quest) =>
				quest.id !== '1412491570820812933' &&
				!quest.isCompleted() &&
				!quest.isExpired(),
		);
	}

	getApplicationData(ids: string[]) {
		const query = new URLSearchParams();
		ids.forEach((id) => query.append('application_ids', id));
		return this.client.rest.get(`/applications/public`, {
			query,
		}) as Promise<
			{
				// Partial<ApplicationData>
				id: string;
				name: string;
				icon: string;
				description: string;
				executables: {
					os: string;
					name: string;
					is_launcher: boolean;
				}[];
			}[]
		>;
	}

	acceptQuest(questId: string) {
		return this.client.rest
			.post(`/quests/${questId}/enroll`, {
				body: {
					location: 11, // QUEST_HOME_DESKTOP | https://docs.discord.food/resources/quests#quest-content-type
					is_targeted: false,
					metadata_raw: null,
				},
			})
			.then((r) => {
				const quest = this.get(questId);
				quest?.updateUserStatus(r as any);
				return quest;
			});
	}

	private async timeout(ms: number) {
		return new Promise((resolve) => setTimeout(resolve, ms));
	}

	private getQuestType(taskName: QuestTaskConfigType): QuestType {
		switch (taskName) {
			case 'WATCH_VIDEO':
			case 'WATCH_VIDEO_ON_MOBILE':
				return 'VIDEO';
			case 'PLAY_ON_DESKTOP':
				return 'DESKTOP';
			case 'STREAM_ON_DESKTOP':
				return 'STREAM';
			case 'PLAY_ACTIVITY':
				return 'ACTIVITY';
			default:
				return 'UNKNOWN';
		}
	}

	initQuestUI(quest: Quest): QuestUIState {
		const taskConfig = quest.config.task_config;
		const taskName = [
			'WATCH_VIDEO',
			'PLAY_ON_DESKTOP',
			'STREAM_ON_DESKTOP',
			'PLAY_ACTIVITY',
			'WATCH_VIDEO_ON_MOBILE',
		].find(
			(x) => taskConfig.tasks[x as QuestTaskConfigType] != null,
		) as QuestTaskConfigType;
		
		const secondsNeeded = taskConfig.tasks[taskName]?.target ?? 0;
		const secondsDone = quest.userStatus?.progress?.[taskName]?.value ?? 0;
		
		const uiState: QuestUIState = {
			id: quest.id,
			name: quest.config.messages.quest_name,
			applicationName: quest.config.application.name,
			type: this.getQuestType(taskName),
			status: 'pending',
			progress: secondsNeeded > 0 ? Math.round((secondsDone / secondsNeeded) * 100) : 0,
			secondsDone,
			secondsNeeded,
			timeRemaining: Math.max(0, secondsNeeded - secondsDone),
			startedAt: Date.now(),
		};
		
		stateManager.addQuest(uiState);
		return uiState;
	}

	async doingQuest(quest: Quest) {
		const questName = quest.config.messages.quest_name;
		const questId = quest.id;
		
		// Initialize UI state
		this.initQuestUI(quest);
		
		if (!quest.isEnrolledQuest()) {
			stateManager.setQuestStatus(questId, 'enrolling');
			stateManager.info(`Enrolling in quest "${questName}"...`, questId);
			await this.acceptQuest(quest.id);
			stateManager.success(`Enrolled in "${questName}"`, questId);
		}
		const applicationName = quest.config.application.name;
		const taskConfig = quest.config.task_config;
		const taskName = [
			'WATCH_VIDEO',
			'PLAY_ON_DESKTOP',
			'STREAM_ON_DESKTOP',
			'PLAY_ACTIVITY',
			'WATCH_VIDEO_ON_MOBILE',
		].find(
			(x) => taskConfig.tasks[x as QuestTaskConfigType] != null,
		) as QuestTaskConfigType;
		const secondsNeeded = taskConfig.tasks[taskName].target;
		let secondsDone = quest.userStatus?.progress?.[taskName]?.value ?? 0;
		if (
			taskName === 'WATCH_VIDEO' ||
			taskName === 'WATCH_VIDEO_ON_MOBILE'
		) {
			stateManager.setQuestStatus(questId, 'active');
			stateManager.info(`Spoofing video for "${questName}"...`, questId);

			const maxFuture = 10,
				speed = 7,
				interval = 1;
			const enrolledAt = new Date(
				quest.userStatus?.enrolled_at as any,
			).getTime();
			let completed = false;

			while (true) {
				const maxAllowed =
					Math.floor((Date.now() - enrolledAt) / 1000) + maxFuture;
				const diff = maxAllowed - secondsDone;
				const timestamp = secondsDone + speed;

				if (diff >= speed) {
					try {
						const res = (await this.client.rest.post(
							`/quests/${quest.id}/video-progress`,
							{
								body: {
									timestamp: Math.min(
										secondsNeeded,
										timestamp + Math.random(),
									),
								},
							},
						)) as any;

						completed = res.completed_at != null;
						secondsDone = Math.min(secondsNeeded, timestamp);

						stateManager.updateQuest(questId, { secondsDone });

						if (completed) {
							break;
						}
					} catch (error: any) {
						if (error?.status === 429) {
							const retryAfter = error.body?.retry_after ?? 5;
							stateManager.warning(
								`Rate limited, waiting ${retryAfter + 1}s...`,
								questId,
							);
							await this.timeout((retryAfter + 1) * 1000);
							continue;
						}
						stateManager.error(`Video progress error: ${error}`, questId);
					}
				}

				if (timestamp >= secondsNeeded) {
					break;
				}
				await this.timeout(interval * 1000);
			}

			if (!completed) {
				try {
					await this.client.rest.post(`/quests/${quest.id}/video-progress`, {
						body: { timestamp: secondsNeeded },
					});
				} catch {}
			}

			stateManager.setQuestCompleted(questId);
			stateManager.success(`Quest "${questName}" completed!`, questId);
		} else if (taskName === 'PLAY_ON_DESKTOP') {
			stateManager.setQuestStatus(questId, 'active');
			stateManager.info(`Spoofing game for "${questName}" (${applicationName})...`, questId);

			const interval = Constants.POLL_INTERVAL;

			while (!quest.isCompleted()) {
				const currentSecondsDone =
					(quest.userStatus?.progress?.[taskName]?.value as number) || 0;

				try {
					const res = (await this.client.rest.post(
						`/quests/${quest.id}/heartbeat`,
						{
							body: {
								application_id: quest.config.application.id,
								terminal: false,
							},
						},
					)) as any;

					quest.updateUserStatus(res);

					const updatedSeconds =
						(quest.userStatus?.progress?.[taskName]?.value as number) ||
						currentSecondsDone;
					stateManager.updateQuest(questId, { secondsDone: updatedSeconds });

					if (res.completed_at || updatedSeconds >= secondsNeeded) {
						break;
					}
				} catch (error: any) {
					if (error?.status === 429) {
						const retryAfter = error.body?.retry_after ?? 10;
						stateManager.warning(
							`Rate limited, waiting ${retryAfter + 1}s...`,
							questId,
						);
						await this.timeout((retryAfter + 1) * 1000);
						continue;
					}
					stateManager.error(`Heartbeat error: ${error}`, questId);
				}

				await this.timeout(interval * 1000);
			}

			try {
				await this.client.rest.post(`/quests/${quest.id}/heartbeat`, {
					body: {
						application_id: quest.config.application.id,
						terminal: true,
					},
				});
			} catch {}

			stateManager.setQuestCompleted(questId);
			stateManager.success(`Quest "${questName}" completed!`, questId);
		} else if (taskName === 'STREAM_ON_DESKTOP') {
			stateManager.setQuestStatus(questId, 'active');
			stateManager.info(`Spoofing stream for "${questName}"...`, questId);

			const interval = Constants.HEARTBEAT_INTERVAL;
			const pid = Math.floor(Math.random() * 29000) + 1000;
			const streamKey = `call:0:${pid}`;

			while (!quest.isCompleted()) {
				const currentSecondsDone =
					(quest.userStatus?.progress?.[taskName]?.value as number) || 0;

				try {
					const res = (await this.client.rest.post(
						`/quests/${quest.id}/heartbeat`,
						{
							body: {
								stream_key: streamKey,
								terminal: false,
							},
						},
					)) as any;

					quest.updateUserStatus(res);

					const updatedSeconds =
						(quest.userStatus?.progress?.[taskName]?.value as number) ||
						currentSecondsDone;
					stateManager.updateQuest(questId, { secondsDone: updatedSeconds });

					if (res.completed_at || updatedSeconds >= secondsNeeded) {
						break;
					}
				} catch (error: any) {
					if (error?.status === 429) {
						const retryAfter = error.body?.retry_after ?? 10;
						stateManager.warning(
							`Rate limited, waiting ${retryAfter + 1}s...`,
							questId,
						);
						await this.timeout((retryAfter + 1) * 1000);
						continue;
					}
					stateManager.error(`Heartbeat error: ${error}`, questId);
				}

				await this.timeout(interval * 1000);
			}

			try {
				await this.client.rest.post(`/quests/${quest.id}/heartbeat`, {
					body: {
						stream_key: streamKey,
						terminal: true,
					},
				});
			} catch {}

			stateManager.setQuestCompleted(questId);
			stateManager.success(`Quest "${questName}" completed!`, questId);
		} else if (taskName === 'PLAY_ACTIVITY') {
			stateManager.setQuestStatus(questId, 'active');
			stateManager.info(`Spoofing activity for "${questName}"...`, questId);

			const interval = Constants.HEARTBEAT_INTERVAL;
			const streamKey = 'call:0:1';

			while (!quest.isCompleted()) {
				const currentSecondsDone =
					(quest.userStatus?.progress?.[taskName]?.value as number) || 0;

				try {
					const res = (await this.client.rest.post(
						`/quests/${quest.id}/heartbeat`,
						{
							body: {
								stream_key: streamKey,
								terminal: false,
							},
						},
					)) as any;

					quest.updateUserStatus(res);

					const updatedSeconds =
						(quest.userStatus?.progress?.[taskName]?.value as number) ||
						currentSecondsDone;
					stateManager.updateQuest(questId, { secondsDone: updatedSeconds });

					if (res.completed_at || updatedSeconds >= secondsNeeded) {
						break;
					}
				} catch (error: any) {
					if (error?.status === 429) {
						const retryAfter = error.body?.retry_after ?? 10;
						stateManager.warning(
							`Rate limited, waiting ${retryAfter + 1}s...`,
							questId,
						);
						await this.timeout((retryAfter + 1) * 1000);
						continue;
					}
					stateManager.error(`Heartbeat error: ${error}`, questId);
				}

				await this.timeout(interval * 1000);
			}

			try {
				await this.client.rest.post(`/quests/${quest.id}/heartbeat`, {
					body: {
						stream_key: streamKey,
						terminal: true,
					},
				});
			} catch {}

			stateManager.setQuestCompleted(questId);
			stateManager.success(`Quest "${questName}" completed!`, questId);
		} else {
			stateManager.updateQuest(questId, {
				status: 'unsupported',
				errorMessage: 'Unknown type',
			});
			stateManager.warning(
				`"${questName}" has unknown quest type. Use Discord app.`,
				questId,
			);
		}
	}


}
