import React from 'react';
import { Box } from 'ink';
import { Header } from './components/Header';
import { QuestTable } from './components/QuestTable';
import { LogPanel } from './components/LogPanel';
import { LoadingScreen } from './components/LoadingScreen';
import { useAppState } from './hooks';

export function App(): React.ReactElement {
	const state = useAppState();

	if (state.isLoading && !state.isConnected) {
		return <LoadingScreen />;
	}

	return (
		<Box flexDirection="column" padding={1}>
			<Header />
			<Box marginTop={1}>
				<QuestTable />
			</Box>
			<Box marginTop={1}>
				<LogPanel maxLines={6} />
			</Box>
		</Box>
	);
}
