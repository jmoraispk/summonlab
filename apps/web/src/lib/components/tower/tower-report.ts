/** Turns a reward key such as `company-experience` into words a player reads: "Company experience". */
export function rewardLabel(key: string): string {
	// Equipment keys carry a type prefix (`equipment-bronze-shield`); the player reads "Bronze shield".
	const words = key
		.replace(/^equipment-/u, '')
		.replaceAll(/[-_]+/gu, ' ')
		.trim();
	return words ? `${words[0]!.toUpperCase()}${words.slice(1)}` : 'Unknown reward';
}

/** The line under the report heading: what the expedition achieved, in plain words. */
export function reportSummary(
	outcome: 'victory' | 'defeat' | 'extracted',
	floorObjective: string | null
): string {
	if (outcome === 'defeat') {
		return 'The survivors are back in the Village. Let them rest before you try again.';
	}
	if (outcome === 'extracted') {
		return floorObjective
			? `Floor objective complete: ${floorObjective}.`
			: 'The company made it back to the Village.';
	}
	return 'The fight is won and recorded on this expedition.';
}
