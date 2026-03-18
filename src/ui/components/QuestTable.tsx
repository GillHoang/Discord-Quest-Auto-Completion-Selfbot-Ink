import React from 'react';
import { Box, Text } from 'ink';
import { useQuests } from '../hooks';
import { colors, icons } from '../theme';
import { QuestRow } from './QuestRow';
import type { QuestStatus } from '../../state';

export function QuestTable(): React.ReactElement {
	const quests = useQuests();

	if (quests.length === 0) {
		return (
			<Box borderStyle="round" borderColor={colors.border} paddingX={1} paddingY={1} flexDirection="column">
				<Text color={colors.muted}>{icons.quest} No quests found</Text>
			</Box>
		);
	}

	// Sort: active first, then pending, then completed, then errors
	const sortedQuests = [...quests].sort((a, b) => {
		const order: Record<QuestStatus, number> = { active: 0, enrolling: 1, pending: 2, completed: 3, error: 4, unsupported: 5 };
		return (order[a.status] ?? 99) - (order[b.status] ?? 99);
	});

	return (
		<Box borderStyle="round" borderColor={colors.border} flexDirection="column" paddingX={0}>
			{/* Header */}
			<Box paddingX={1} borderStyle="single" borderBottom borderTop={false} borderLeft={false} borderRight={false} borderColor={colors.border}>
				<Box width={3}>
					<Text color={colors.muted}></Text>
				</Box>
				<Box width={27}>
					<Text color={colors.muted} bold>Quest Name</Text>
				</Box>
				<Box width={8}>
					<Text color={colors.muted} bold>Type</Text>
				</Box>
				<Box width={24}>
					<Text color={colors.muted} bold>Progress</Text>
				</Box>
				<Box>
					<Text color={colors.muted} bold>Time</Text>
				</Box>
			</Box>
			
			{/* Quest Rows */}
			{sortedQuests.map((quest) => (
				<QuestRow key={quest.id} quest={quest} />
			))}
		</Box>
	);
}
