import type { ReturnRecap } from '@summonlab/contracts';
import { describe, expect, it } from 'vitest';

import { shouldPresentReturnRecap } from './return-recap';

function recap(eventCount: number, clockSyncs: number, toCursor = 6): ReturnRecap {
	return {
		runId: '00000000-0000-4000-8000-000000000001',
		fromCursor: toCursor - eventCount,
		toCursor,
		fromGameTime: '2000-01-01T00:00:00.000Z',
		toGameTime: '2000-01-01T00:07:00.000Z',
		spanGameMinutes: 7,
		eventCount,
		omittedEventCount: 0,
		headline: 'Hearth 01 moved while you were away.',
		summary: `${eventCount} authoritative changes.`,
		counts: {
			plansCreated: 0,
			routinesCompleted: 0,
			activitiesCompleted: 0,
			travelArrivals: 0,
			failures: 0,
			clockSyncs
		},
		deltas: [],
		highlights: []
	};
}

describe('return recap presentation', () => {
	it('skips a recap that only contains clock syncs', () => {
		expect(shouldPresentReturnRecap(recap(2, 2), 4)).toBe(false);
	});

	it('presents a recap when anything besides a clock sync happened', () => {
		expect(shouldPresentReturnRecap(recap(3, 2), 3)).toBe(true);
	});

	it('skips empty or stale recaps', () => {
		expect(shouldPresentReturnRecap(recap(0, 0), 6)).toBe(false);
		expect(shouldPresentReturnRecap(recap(2, 0, 6), 6)).toBe(false);
	});
});
