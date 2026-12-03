import type { CampaignObjectiveProjection } from '@summonlab/contracts';
import { describe, expect, it } from 'vitest';

import type { CityIntroduction } from './city';
import { nextStepFor } from './next-step';

function introduction(
	stage: CityIntroduction['stage'],
	summonedHeroCount: CityIntroduction['summonedHeroCount'] = 0,
	answeredHeroCount = 0
): CityIntroduction {
	return { stage, summonedHeroCount, answeredHeroCount, nextHero: null, summonedHeroes: [] };
}

function objectives(activeObjectiveId: string | null): CampaignObjectiveProjection {
	return { activeObjectiveId } as CampaignObjectiveProjection;
}

describe('nextStepFor', () => {
	it('walks the prologue through the Summoning House', () => {
		expect(
			nextStepFor({ introduction: introduction('village-entry'), objectives: null })
		).toMatchObject({
			action: 'summoning-house',
			text: expect.stringContaining('call your first hero')
		});
		expect(
			nextStepFor({ introduction: introduction('summoning', 1), objectives: null })?.text
		).toBe('1 hero has arrived. Summon the rest of the company in the Summoning House.');
		expect(
			nextStepFor({ introduction: introduction('first-voices', 3, 2), objectives: null })?.text
		).toBe('Ask each hero one question in the Summoning House. 2 of 3 have answered.');
		expect(
			nextStepFor({ introduction: introduction('first-voices', 3, 3), objectives: null })
		).toMatchObject({ key: 'house-finish', action: 'summoning-house' });
	});

	it('sends the arrived company to the Tower for the First Ember', () => {
		const step = nextStepFor({
			introduction: introduction('complete', 3, 3),
			objectives: objectives('recover-the-first-ember')
		});
		expect(step).toMatchObject({ action: 'tower', actionLabel: 'Go to the Tower' });
		expect(step?.text).toContain('Floor 01');
	});

	it('never points at the unopened Forge', () => {
		expect(
			nextStepFor({
				introduction: introduction('complete', 3, 3),
				objectives: objectives('forge-the-starter-arms')
			})
		).toMatchObject({ action: 'tower', text: expect.stringContaining('not open') });
	});

	it('explains the Ember choice and the finished state', () => {
		expect(
			nextStepFor({
				introduction: introduction('complete', 3, 3),
				objectives: objectives('bind-the-first-promise')
			})
		).toMatchObject({ action: null, text: expect.stringContaining('Kitchen') });
		expect(
			nextStepFor({ introduction: introduction('complete', 3, 3), objectives: objectives(null) })
		).toMatchObject({ key: 'objective-done', action: 'tower' });
	});

	it('gives every step a distinct key so the guide reopens when it changes', () => {
		const keys = [
			nextStepFor({ introduction: introduction('summoning', 1), objectives: null })?.key,
			nextStepFor({ introduction: introduction('summoning', 2), objectives: null })?.key,
			nextStepFor({ introduction: introduction('first-voices', 3, 0), objectives: null })?.key,
			nextStepFor({ introduction: introduction('first-voices', 3, 1), objectives: null })?.key
		];
		expect(new Set(keys).size).toBe(keys.length);
	});
});
