import { useState, useEffect, useRef } from 'react';
import { spinnerFrames } from '../theme';

export function useSpinner(isActive: boolean): string {
	const [frame, setFrame] = useState(0);
	const intervalRef = useRef<NodeJS.Timeout | null>(null);

	useEffect(() => {
		if (!isActive) {
			return;
		}

		intervalRef.current = setInterval(() => {
			setFrame(f => (f + 1) % spinnerFrames.length);
		}, 80);

		return () => {
			if (intervalRef.current) {
				clearInterval(intervalRef.current);
			}
		};
	}, [isActive]);

	return isActive ? spinnerFrames[frame] : ' ';
}
