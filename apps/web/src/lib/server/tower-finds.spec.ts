import { TOWER_FLOOR_01_EXPLORATION, loadTowerBand01 } from '@summonlab/content';
import { describe, expect, it } from 'vitest';

import { projectTowerViewFromState } from './tower';
import { explorationFinds } from './tower-finds';

describe('Tower floor finds', () => {
	it('lists what Floor 01 actually holds, objective first', () => {
		expect(explorationFinds(TOWER_FLOOR_01_EXPLORATION)).toEqual([
			'First Ember',
			'Company experience ×25',
			'Bronze shield',
			'Healing potion ×1',
			'Ember cinder ×2',
			'Mineral core ×1'
		]);
	});

	it('shows the finds on the Floor 01 card instead of the unpaid mission grants', async () => {
		const view = projectTowerViewFromState(await loadTowerBand01(), null);
		expect(view.floors[0]!.rewards).toEqual(explorationFinds(TOWER_FLOOR_01_EXPLORATION));
		expect(view.floors[0]!.rewards.join(' ')).not.toContain('Party Experience');
	});
});
