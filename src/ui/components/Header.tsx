import React from 'react';
import { Box, Text } from 'ink';
import { colors, icons } from '../theme';
import { useAppState, useQuestStats } from '../hooks';

export function Header(): React.ReactElement {
	const state = useAppState();
	const stats = useQuestStats();

	const getStatusText = (): string => {
		if (state.isLoading) return 'Connecting...';
		if (state.isConnected) return 'Connected';
		return 'Disconnected';
	};

	const getStatusColor = (): string => {
		if (state.isLoading) return 'yellow';
		if (state.isConnected) return 'green';
		return 'red';
	};

	const statusText = getStatusText();
	const statusColor = getStatusColor();

	return (
		<Box flexDirection="column" borderStyle="round" borderColor={colors.primary} paddingX={1}>
			<Box justifyContent="space-between">
				<Box>
					<Text color={colors.discord} bold>{icons.discord} Discord Quest Bot</Text>
					{state.username && (
						<Text color={colors.muted}> - @{state.username}</Text>
					)}
				</Box>
				<Text color={statusColor}>{statusText}</Text>
			</Box>
			
			{!state.isLoading && stats.total > 0 && (
				<Box marginTop={1}>
					<Text color={colors.muted}>Quests: </Text>
					<Text color="green" bold>{stats.completed}</Text>
					<Text color={colors.muted}>/{stats.total} completed</Text>
					{stats.active > 0 && (
						<>
							<Text color={colors.muted}> | </Text>
							<Text color="cyan">{stats.active}</Text>
							<Text color={colors.muted}> active</Text>
						</>
					)}
					{stats.errors > 0 && (
						<>
							<Text color={colors.muted}> | </Text>
							<Text color="red">{stats.errors}</Text>
							<Text color={colors.muted}> errors</Text>
						</>
					)}
				</Box>
			)}
		</Box>
	);
}
