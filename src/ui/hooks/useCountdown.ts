import { useState, useEffect, useRef } from 'react';

export function useCountdown(targetSeconds: number, secondsDone: number, isActive: boolean): string {
	const [timeString, setTimeString] = useState('--:--');
	const intervalRef = useRef<NodeJS.Timeout | null>(null);

	useEffect(() => {
		if (!isActive) {
			if (secondsDone >= targetSeconds) {
				setTimeString('00:00');
			}
			return;
		}

		const updateTime = () => {
			const remaining = Math.max(0, targetSeconds - secondsDone);
			const minutes = Math.floor(remaining / 60);
			const seconds = remaining % 60;
			setTimeString(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
		};

		updateTime();
		intervalRef.current = setInterval(updateTime, 1000);

		return () => {
			if (intervalRef.current) {
				clearInterval(intervalRef.current);
			}
		};
	}, [targetSeconds, secondsDone, isActive]);

	return timeString;
}

export function formatTime(seconds: number): string {
	if (seconds <= 0) return '00:00';
	const mins = Math.floor(seconds / 60);
	const secs = Math.floor(seconds % 60);
	return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function formatTimeVerbose(seconds: number): string {
	if (seconds <= 0) return 'Done';
	const mins = Math.floor(seconds / 60);
	const secs = Math.floor(seconds % 60);
	if (mins > 0) {
		return `${mins}m ${secs}s`;
	}
	return `${secs}s`;
}
