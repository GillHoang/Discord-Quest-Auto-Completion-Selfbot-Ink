import { useState, useEffect } from 'react';
import { stateManager, AppState, QuestUIState } from '../../state';

export function useAppState(): AppState {
	const [state, setState] = useState<AppState>(stateManager.getState());

	useEffect(() => {
		const handleUpdate = (newState: AppState) => {
			setState({ ...newState, quests: new Map(newState.quests) });
		};

		stateManager.on('update', handleUpdate);
		return () => {
			stateManager.off('update', handleUpdate);
		};
	}, []);

	return state;
}

export function useQuests(): QuestUIState[] {
	const state = useAppState();
	return Array.from(state.quests.values());
}

export function useQuestStats() {
	const quests = useQuests();
	return {
		total: quests.length,
		completed: quests.filter(q => q.status === 'completed').length,
		active: quests.filter(q => q.status === 'active' || q.status === 'enrolling').length,
		pending: quests.filter(q => q.status === 'pending').length,
		errors: quests.filter(q => q.status === 'error' || q.status === 'unsupported').length,
	};
}
