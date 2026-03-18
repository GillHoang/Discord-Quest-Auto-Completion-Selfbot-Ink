// Color theme for the Discord Quest Bot UI

export const colors = {
	// Status colors
	pending: 'yellow',
	active: 'cyan',
	enrolling: 'blue',
	completed: 'green',
	error: 'red',
	unsupported: 'gray',

	// UI colors
	primary: 'cyan',
	secondary: 'gray',
	accent: 'magenta',
	muted: 'gray',
	border: 'gray',

	// Log level colors
	logInfo: 'white',
	logSuccess: 'green',
	logWarning: 'yellow',
	logError: 'red',

	// Discord branding
	discord: 'blue',
} as const;

export const icons = {
	// Status icons
	pending: '⏳',
	enrolling: '📝',
	active: '🔄',
	completed: '✅',
	error: '❌',
	unsupported: '⚠️',

	// Quest type icons
	video: '🎬',
	desktop: '🎮',
	stream: '📺',
	activity: '🎯',
	unknown: '❓',

	// UI icons
	discord: '🎮',
	user: '👤',
	quest: '📜',
	time: '⏱️',
	progress: '📊',
	log: '📋',

	// Misc
	arrow: '→',
	bullet: '•',
	check: '✓',
	cross: '✗',
	spinner: '◐',
} as const;

export const spinnerFrames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];

// Box drawing characters
export const box = {
	topLeft: '┌',
	topRight: '┐',
	bottomLeft: '└',
	bottomRight: '┘',
	horizontal: '─',
	vertical: '│',
	teeRight: '├',
	teeLeft: '┤',
	teeDown: '┬',
	teeUp: '┴',
	cross: '┼',
} as const;

export function getStatusColor(status: string): string {
	return colors[status as keyof typeof colors] || colors.muted;
}

export function getStatusIcon(status: string): string {
	return icons[status as keyof typeof icons] || icons.unknown;
}

export function getQuestTypeIcon(type: string): string {
	const typeMap: Record<string, string> = {
		VIDEO: icons.video,
		DESKTOP: icons.desktop,
		STREAM: icons.stream,
		ACTIVITY: icons.activity,
		UNKNOWN: icons.unknown,
	};
	return typeMap[type] || icons.unknown;
}
