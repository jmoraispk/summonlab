import { describe, expect, it } from 'vitest';

import { reportSummary, rewardLabel } from './tower-report';

describe('Tower report wording', () => {
	it('turns reward keys into words', () => {
		expect(rewardLabel('company-experience')).toBe('Company experience');
		expect(rewardLabel('ward_bronze')).toBe('Ward bronze');
		expect(rewardLabel('equipment-bronze-shield')).toBe('Bronze shield');
		expect(rewardLabel('')).toBe('Unknown reward');
	});

	it('says what the expedition achieved', () => {
		expect(reportSummary('extracted', 'Recover the First Ember')).toBe(
			'Floor objective complete: Recover the First Ember.'
		);
		expect(reportSummary('extracted', null)).toBe('The company made it back to the Village.');
		expect(reportSummary('defeat', 'Recover the First Ember')).toContain('rest');
	});
});
