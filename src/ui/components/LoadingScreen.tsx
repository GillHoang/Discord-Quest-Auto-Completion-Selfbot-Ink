import React from 'react';
import { Box, Text } from 'ink';
import { colors } from '../theme';
import { useSpinner } from '../hooks/useSpinner';

export function LoadingScreen(): React.ReactElement {
	const spinner = useSpinner(true);

	return (
		<Box flexDirection="column" alignItems="center" justifyContent="center" padding={2}>
			<Box marginBottom={1}>
				<Text color={colors.primary} bold>🎮 Discord Quest Bot</Text>
			</Box>
			<Box>
				<Text color={colors.active}>{spinner} </Text>
				<Text color={colors.muted}>Connecting to Discord...</Text>
			</Box>
		</Box>
	);
}
