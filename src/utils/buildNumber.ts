import { stateManager } from '../state';

const FALLBACK_BUILD_NUMBER = 504649;

export async function fetchLatestBuildNumber(): Promise<number> {
	const userAgent =
		'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36';

	try {
		stateManager.info('Fetching latest Discord build number...');

		const response = await fetch('https://discord.com/app', {
			headers: { 'User-Agent': userAgent },
		});

		if (!response.ok) {
			stateManager.warning(
				`Failed to fetch Discord page (${response.status}), using fallback`,
			);
			return FALLBACK_BUILD_NUMBER;
		}

		const html = await response.text();

		// Find JS asset files
		let scripts = html.match(/\/assets\/([a-f0-9]+)\.js/g);
		if (!scripts || scripts.length === 0) {
			const altScripts = html.match(/src="(\/assets\/[^"]+\.js)"/g);
			if (altScripts) {
				scripts = altScripts.map((s) =>
					s.replace('src="', '').replace('"', ''),
				);
			}
		}

		if (!scripts || scripts.length === 0) {
			stateManager.warning('No JS assets found, using fallback');
			return FALLBACK_BUILD_NUMBER;
		}

		// Check last 5 scripts for build number
		const lastScripts = scripts.slice(-5);
		for (const scriptPath of lastScripts) {
			try {
				const assetUrl = scriptPath.startsWith('/')
					? `https://discord.com${scriptPath}`
					: `https://discord.com${scriptPath}`;

				const assetResponse = await fetch(assetUrl, {
					headers: { 'User-Agent': userAgent },
				});

				if (!assetResponse.ok) continue;

				const jsContent = await assetResponse.text();
				const match = jsContent.match(/buildNumber["\s:]+["\s]*(\d{5,7})/);

				if (match) {
					const buildNumber = parseInt(match[1], 10);
					stateManager.success(`Build number: ${buildNumber}`);
					return buildNumber;
				}
			} catch {
				continue;
			}
		}

		stateManager.warning(
			`Build number not found, using fallback ${FALLBACK_BUILD_NUMBER}`,
		);
		return FALLBACK_BUILD_NUMBER;
	} catch (error) {
		stateManager.warning(
			`Error fetching build number: ${error}, using fallback ${FALLBACK_BUILD_NUMBER}`,
		);
		return FALLBACK_BUILD_NUMBER;
	}
}
