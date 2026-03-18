import { EventEmitter } from 'node:events';

export type QuestStatus = 'pending' | 'enrolling' | 'active' | 'completed' | 'error' | 'unsupported';
export type QuestType = 'VIDEO' | 'DESKTOP' | 'STREAM' | 'ACTIVITY' | 'UNKNOWN';

export interface QuestUIState {
	id: string;
	name: string;
	applicationName: string;
	type: QuestType;
	status: QuestStatus;
	progress: number; // 0-100 percentage
	secondsDone: number;
	secondsNeeded: number;
	timeRemaining: number; // seconds remaining
	errorMessage?: string;
	startedAt?: number;
}

export interface AppState {
	username: string | null;
	userId: string | null;
	isConnected: boolean;
	isLoading: boolean;
	quests: Map<string, QuestUIState>;
	logs: LogEntry[];
}

export interface LogEntry {
	id: number;
	timestamp: Date;
	level: 'info' | 'success' | 'warning' | 'error';
	message: string;
	questId?: string;
}

class StateManager extends EventEmitter {
	private state: AppState = {
		username: null,
		userId: null,
		isConnected: false,
		isLoading: true,
		quests: new Map(),
		logs: [],
	};

	private logIdCounter = 0;

	getState(): AppState {
		return this.state;
	}

	// User state
	setUser(username: string, userId: string) {
		this.state.username = username;
		this.state.userId = userId;
		this.state.isConnected = true;
		this.emit('update', this.state);
	}

	setLoading(isLoading: boolean) {
		this.state.isLoading = isLoading;
		this.emit('update', this.state);
	}

	// Quest state
	addQuest(quest: QuestUIState) {
		this.state.quests.set(quest.id, quest);
		this.emit('update', this.state);
	}

	updateQuest(questId: string, updates: Partial<QuestUIState>) {
		const quest = this.state.quests.get(questId);
		if (quest) {
			Object.assign(quest, updates);
			// Recalculate progress percentage
			if (updates.secondsDone !== undefined || updates.secondsNeeded !== undefined) {
				quest.progress = quest.secondsNeeded > 0 
					? Math.min(100, Math.round((quest.secondsDone / quest.secondsNeeded) * 100))
					: 0;
				quest.timeRemaining = Math.max(0, quest.secondsNeeded - quest.secondsDone);
			}
			this.emit('update', this.state);
		}
	}

	setQuestStatus(questId: string, status: QuestStatus) {
		this.updateQuest(questId, { status });
	}

	setQuestProgress(questId: string, secondsDone: number) {
		this.updateQuest(questId, { secondsDone });
	}

	setQuestCompleted(questId: string) {
		this.updateQuest(questId, { 
			status: 'completed', 
			progress: 100,
			timeRemaining: 0 
		});
	}

	setQuestError(questId: string, errorMessage: string) {
		this.updateQuest(questId, { 
			status: 'error', 
			errorMessage 
		});
	}

	// Logging
	log(level: LogEntry['level'], message: string, questId?: string) {
		const entry: LogEntry = {
			id: ++this.logIdCounter,
			timestamp: new Date(),
			level,
			message,
			questId,
		};
		this.state.logs.push(entry);
		// Keep only last 100 logs
		if (this.state.logs.length > 100) {
			this.state.logs = this.state.logs.slice(-100);
		}
		this.emit('update', this.state);
		this.emit('log', entry);
	}

	info(message: string, questId?: string) {
		this.log('info', message, questId);
	}

	success(message: string, questId?: string) {
		this.log('success', message, questId);
	}

	warning(message: string, questId?: string) {
		this.log('warning', message, questId);
	}

	error(message: string, questId?: string) {
		this.log('error', message, questId);
	}

	// Get quest stats
	getQuestStats() {
		const quests = Array.from(this.state.quests.values());
		return {
			total: quests.length,
			completed: quests.filter(q => q.status === 'completed').length,
			active: quests.filter(q => q.status === 'active').length,
			pending: quests.filter(q => q.status === 'pending').length,
			errors: quests.filter(q => q.status === 'error').length,
		};
	}
}

// Singleton instance
export const stateManager = new StateManager();
