import React from 'react';
import { Box, Text } from 'ink';
import { useAppState } from '../hooks';
import { colors, icons } from '../theme';
import type { LogEntry } from '../../state';

function formatTimestamp(date: Date): string {
	const h = date.getHours().toString().padStart(2, '0');
	const m = date.getMinutes().toString().padStart(2, '0');
	const s = date.getSeconds().toString().padStart(2, '0');
	return `${h}:${m}:${s}`;
}

interface LogLineProps {
	entry: LogEntry;
}

function LogLine({ entry }: LogLineProps): React.ReactElement {
	let color: string;
	let icon: string;
	
	switch (entry.level) {
		case 'success':
			color = colors.logSuccess;
			icon = icons.check;
			break;
		case 'warning':
			color = colors.logWarning;
			icon = icons.unsupported;
			break;
		case 'error':
			color = colors.logError;
			icon = icons.cross;
			break;
		default:
			color = colors.logInfo;
			icon = icons.bullet;
	}

	return (
		<Box>
			<Text color={colors.muted}>[{formatTimestamp(entry.timestamp)}] </Text>
			<Text color={color}>{icon} </Text>
			<Text color={color}>{entry.message}</Text>
		</Box>
	);
}

interface LogPanelProps {
	maxLines?: number;
}

export function LogPanel({ maxLines = 8 }: LogPanelProps): React.ReactElement {
	const state = useAppState();
	const recentLogs = state.logs.slice(-maxLines);

	return (
		<Box borderStyle="round" borderColor={colors.border} flexDirection="column" paddingX={1}>
			<Box marginBottom={1}>
				<Text color={colors.muted} bold>{icons.log} Logs</Text>
			</Box>
			
			{recentLogs.length === 0 ? (
				<Text color={colors.muted}>No logs yet...</Text>
			) : (
				recentLogs.map((entry) => (
					<LogLine key={entry.id} entry={entry} />
				))
			)}
		</Box>
	);
}
