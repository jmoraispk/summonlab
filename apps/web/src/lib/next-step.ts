import type { CityViewModel } from './city';

export type NextStepAction = 'summoning-house' | 'tower' | null;

export interface NextStep {
	/** Stable key for the step; the guide reopens whenever it changes. */
	readonly key: string;
	readonly text: string;
	readonly action: NextStepAction;
	readonly actionLabel: string | null;
}

const HOUSE = 'Open the Summoning House';
const TOWER = 'Go to the Tower';

function plural(count: number, one: string, many: string): string {
	return `${count} ${count === 1 ? one : many}`;
}

/**
 * Turns the campaign's current objective into one plain instruction and the control that does it.
 * The prologue reads the Summoning House stage directly because it changes faster than objectives.
 */
export function nextStepFor(
	view: Pick<CityViewModel, 'introduction' | 'objectives'>
): NextStep | null {
	const { introduction } = view;
	if (introduction.stage === 'village-entry') {
		return {
			key: 'house-entry',
			text: 'Open the Summoning House at the glowing circle and call your first hero.',
			action: 'summoning-house',
			actionLabel: HOUSE
		};
	}
	if (introduction.stage === 'summoning') {
		return {
			key: `house-summoning-${introduction.summonedHeroCount}`,
			text: `${plural(introduction.summonedHeroCount, 'hero has', 'heroes have')} arrived. Summon the rest of the company in the Summoning House.`,
			action: 'summoning-house',
			actionLabel: HOUSE
		};
	}
	if (introduction.stage === 'first-voices') {
		const answered = Math.min(introduction.answeredHeroCount, 3);
		return answered < 3
			? {
					key: `house-voices-${answered}`,
					text: `Ask each hero one question in the Summoning House. ${answered} of 3 have answered.`,
					action: 'summoning-house',
					actionLabel: HOUSE
				}
			: {
					key: 'house-finish',
					text: 'Everyone has answered. Finish the introductions to open the rest of the Village.',
					action: 'summoning-house',
					actionLabel: HOUSE
				};
	}
	if (!view.objectives) return null;
	switch (view.objectives.activeObjectiveId) {
		case 'forge-the-starter-arms':
			return {
				key: 'objective-forge',
				text: 'The Forge is not open in campaigns yet. Take the company to Floor 01 in the Tower instead.',
				action: 'tower',
				actionLabel: TOWER
			};
		case 'recover-the-first-ember':
			return {
				key: 'objective-ember',
				text: 'Take the company into Floor 01. Win the fights, pick up the First Ember, then walk back to the entrance and extract.',
				action: 'tower',
				actionLabel: TOWER
			};
		case 'bind-the-first-promise':
			return {
				key: 'objective-bind',
				text: 'The First Ember is home. Choose which building it powers: the Kitchen, the Dormitory, or the Training Ground.',
				action: null,
				actionLabel: null
			};
		case 'cross-the-tower-threshold':
			return {
				key: 'objective-threshold',
				text: 'Lead the company through the Portal into the Tower.',
				action: 'tower',
				actionLabel: TOWER
			};
		case null:
			return {
				key: 'objective-done',
				text: 'Every current objective is done. Floor 01 can be explored again while later floors are prepared.',
				action: 'tower',
				actionLabel: TOWER
			};
		default:
			return null;
	}
}
