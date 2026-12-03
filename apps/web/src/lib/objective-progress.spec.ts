import type { CampaignObjectiveProjection } from '@summonlab/contracts';
import { describe, expect, it } from 'vitest';

import { announceObjectiveProgress, markObjectiveProgress } from './objective-progress';

type Status = 'complete' | 'current' | 'locked';

function projection(runId: string, statuses: readonly Status[]): CampaignObjectiveProjection {
	return {
		runId,
		objectives: statuses.map((status, index) => ({
			objectiveId: `objective-${index}`,
			title: `Objective ${index}`,
			status
		}))
	} as unknown as CampaignObjectiveProjection;
}

describe('objective progress announcements', () => {
	it('names the objective that just finished and the one that replaced it', () => {
		const before = markObjectiveProgress(projection('run-1', ['complete', 'current', 'locked']));
		expect(
			announceObjectiveProgress(before, projection('run-1', ['complete', 'complete', 'current']))
		).toEqual({ completedTitle: 'Objective 1', nextTitle: 'Objective 2' });
	});

	it('says nothing on first load, after a restart, or when nothing changed', () => {
		const current = projection('run-1', ['complete', 'current', 'locked']);
		expect(announceObjectiveProgress(null, current)).toBeNull();
		expect(announceObjectiveProgress(markObjectiveProgress(current), current)).toBeNull();
		expect(
			announceObjectiveProgress(
				markObjectiveProgress(current),
				projection('run-2', ['complete', 'complete', 'current'])
			)
		).toBeNull();
	});

	it('reports the final objective without inventing a next one', () => {
		const before = markObjectiveProgress(projection('run-1', ['complete', 'current']));
		expect(
			announceObjectiveProgress(before, projection('run-1', ['complete', 'complete']))
		).toEqual({
			completedTitle: 'Objective 1',
			nextTitle: null
		});
	});
});
