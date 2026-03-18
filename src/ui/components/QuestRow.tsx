import React from 'react';
import { Box, Text } from 'ink';
import type { QuestUIState } from '../../state';
import { colors, icons, getQuestTypeIcon } from '../theme';
import { useSpinner } from '../hooks/useSpinner';
import { formatTimeVerbose } from '../hooks/useCountdown';

interface ProgressBarProps {
	progress: number;
	width?: number;
}

function ProgressBar({ progress, width = 15 }: ProgressBarProps): React.ReactElement {
	const filled = Math.round((progress / 100) * width);
	const empty = width - filled;
	
	let barColor: string;
	if (progress >= 100) {
		barColor = 'green';
	} else if (progress >= 50) {
		barColor = 'cyan';
	} else if (progress >= 25) {
		barColor = 'yellow';
	} else {
		barColor = 'white';
	}

	return (
		<Box>
			<Text color={barColor}>{'█'.repeat(filled)}</Text>
			<Text color="gray">{'░'.repeat(empty)}</Text>
			<Text color={colors.muted}> {progress.toString().padStart(3)}%</Text>
		</Box>
	);
}

interface QuestRowProps {
	quest: QuestUIState;
}

export function QuestRow({ quest }: QuestRowProps): React.ReactElement {
	const isSpinning = quest.status === 'active' || quest.status === 'enrolling';
	const spinnerChar = useSpinner(isSpinning);

	// Status icon
	let statusIcon: string;
	let statusColor: string;
	
	switch (quest.status) {
		case 'pending':
			statusIcon = icons.pending;
			statusColor = colors.pending;
			break;
		case 'enrolling':
			statusIcon = spinnerChar;
			statusColor = colors.enrolling;
			break;
		case 'active':
			statusIcon = spinnerChar;
			statusColor = colors.active;
			break;
		case 'completed':
			statusIcon = icons.completed;
			statusColor = colors.completed;
			break;
		case 'error':
			statusIcon = icons.error;
			statusColor = colors.error;
			break;
		case 'unsupported':
			statusIcon = icons.unsupported;
			statusColor = colors.unsupported;
			break;
		default:
			statusIcon = '?';
			statusColor = colors.muted;
	}

	const typeIcon = getQuestTypeIcon(quest.type);
	
	const getTimeDisplay = (): string => {
		if (quest.status === 'completed') return 'Done!';
		if (quest.status === 'error' || quest.status === 'unsupported') {
			return quest.errorMessage || 'N/A';
		}
		return formatTimeVerbose(quest.timeRemaining);
	};
	const timeDisplay = getTimeDisplay();

	// Truncate name if too long
	const maxNameLength = 25;
	const displayName = quest.name.length > maxNameLength 
		? quest.name.substring(0, maxNameLength - 1) + '…'
		: quest.name.padEnd(maxNameLength);

	return (
		<Box paddingX={1}>
			{/* Status Icon */}
			<Box width={3}>
				<Text color={statusColor}>{statusIcon}</Text>
			</Box>
			
			{/* Quest Name */}
			<Box width={27}>
				<Text color={quest.status === 'completed' ? 'green' : 'white'}>{displayName}</Text>
			</Box>
			
			{/* Type */}
			<Box width={8}>
				<Text>{typeIcon} </Text>
				<Text color={colors.muted}>{quest.type.substring(0, 5)}</Text>
			</Box>
			
			{/* Progress */}
			<Box width={24}>
				{quest.status === 'unsupported' || quest.status === 'error' ? (
					<Text color={statusColor}>--</Text>
				) : (
					<ProgressBar progress={quest.progress} width={12} />
				)}
			</Box>
			
			{/* Time */}
			<Box>
				<Text color={quest.status === 'completed' ? 'green' : colors.muted}>
					{icons.time} {timeDisplay}
				</Text>
			</Box>
		</Box>
	);
}
