import type { ExplorationFloorDefinition } from '@summonlab/contracts';

import { rewardLabel } from '$lib/components/tower/tower-report';

const OBJECTIVE_FINDS: Record<string, string> = {
	'recover-first-ember': 'First Ember'
};

/**
 * What an expedition can bring back from an explorable floor, read from the floor's own map so the
 * floor card never promises something extraction does not pay. The objective comes first, then
 * experience, gear, supplies and materials.
 */
export function explorationFinds(floor: ExplorationFloorDefinition): string[] {
	const groups: Record<
		'objective' | 'experience' | 'equipment' | 'consumable' | 'resource',
		string[]
	> = { objective: [], experience: [], equipment: [], consumable: [], resource: [] };
	for (const tile of floor.tiles) {
		const interaction = tile.interaction;
		if (!interaction) continue;
		switch (interaction.kind) {
			case 'objective':
				groups.objective.push(
					OBJECTIVE_FINDS[interaction.objectiveId] ?? rewardLabel(interaction.objectiveId)
				);
				break;
			case 'experience':
				groups.experience.push(`${rewardLabel('company-experience')} ×${interaction.amount}`);
				break;
			case 'equipment':
				groups.equipment.push(rewardLabel(interaction.definitionId));
				break;
			case 'consumable':
				groups.consumable.push(`${rewardLabel(interaction.itemId)} ×${interaction.amount}`);
				break;
			case 'resource':
				groups.resource.push(`${rewardLabel(interaction.resourceId)} ×${interaction.amount}`);
				break;
			default:
				break;
		}
	}
	return [
		...groups.objective,
		...groups.experience,
		...groups.equipment,
		...groups.consumable,
		...groups.resource
	];
}
