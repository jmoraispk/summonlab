import type { CampaignObjectiveProjection } from '@summonlab/contracts';

export interface ObjectiveProgressMark {
	readonly runId: string;
	readonly completeIds: ReadonlySet<string>;
}

export interface ObjectiveAnnouncement {
	readonly completedTitle: string;
	readonly nextTitle: string | null;
}

export function markObjectiveProgress(
	projection: CampaignObjectiveProjection
): ObjectiveProgressMark {
	return {
		runId: projection.runId,
		completeIds: new Set(
			projection.objectives
				.filter((objective) => objective.status === 'complete')
				.map((objective) => objective.objectiveId)
		)
	};
}

/**
 * Compares two projections of the same run and describes the objective that just finished.
 * Returns null on first sight, after a run change, or when nothing new completed, so a page load
 * or a restart never announces history the player already saw.
 */
export function announceObjectiveProgress(
	previous: ObjectiveProgressMark | null,
	projection: CampaignObjectiveProjection
): ObjectiveAnnouncement | null {
	if (!previous || previous.runId !== projection.runId) return null;
	const fresh = projection.objectives.filter(
		(objective) =>
			objective.status === 'complete' && !previous.completeIds.has(objective.objectiveId)
	);
	const completed = fresh.at(-1);
	if (!completed) return null;
	return {
		completedTitle: completed.title,
		nextTitle:
			projection.objectives.find((objective) => objective.status === 'current')?.title ?? null
	};
}
