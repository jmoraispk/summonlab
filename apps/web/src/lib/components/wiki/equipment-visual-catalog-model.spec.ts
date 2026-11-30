import { describe, expect, it } from 'vitest';

import { getEquipmentWikiCatalog } from '$lib/server/equipment-wiki-catalog';

import {
	equipmentCatalogPage,
	filterEquipmentCatalog,
	groupEquipmentCatalog
} from './equipment-visual-catalog-model';

const records = getEquipmentWikiCatalog();

describe('equipment gallery filters', () => {
	it('opens on the complete sets in rank order and combines rank, class, and material search', () => {
		expect(
			filterEquipmentCatalog(records, { view: 'sets', q: '', rank: '', equipmentClass: '' })
		).toHaveLength(21);
		const matches = filterEquipmentCatalog(records, {
			view: 'sets',
			q: '  bronze ',
			rank: 'F',
			equipmentClass: 'heavy-armor'
		});
		expect(matches.map((record) => record.assetKey)).toEqual([
			'equipment-v1-f-bronze-heavy-armor-set-reference'
		]);
		expect(
			filterEquipmentCatalog(records, { view: 'sets', q: 'bronze', rank: 'S', equipmentClass: '' })
		).toEqual([]);
	});

	it('keeps weapons and casting focuses separate from armor pieces and shields', () => {
		expect(
			filterEquipmentCatalog(records, {
				view: 'weapons',
				q: 'GREATSWORD',
				rank: '',
				equipmentClass: ''
			})
		).toHaveLength(7);
		const armor = filterEquipmentCatalog(records, {
			view: 'items',
			q: '',
			rank: '',
			equipmentClass: ''
		});
		const weapons = filterEquipmentCatalog(records, {
			view: 'weapons',
			q: '',
			rank: '',
			equipmentClass: ''
		});
		expect(new Set(armor.map((record) => record.equipmentClass))).toEqual(
			new Set(['heavy-armor', 'light-armor', 'robes', 'shield'])
		);
		expect(new Set(weapons.map((record) => record.equipmentClass))).toEqual(
			new Set(['axe', 'bow', 'dagger', 'greatsword', 'mace', 'spear', 'staff', 'sword'])
		);
		expect(weapons).toHaveLength(56);
	});

	it('finds the exact individual piece linked from a complete set', () => {
		expect(
			filterEquipmentCatalog(records, {
				view: 'items',
				q: 'equipment-v1-f-bronze-heavy-armor-head',
				rank: '',
				equipmentClass: ''
			}).map((record) => record.name)
		).toEqual(['Bronze Heavy Armor · Head']);
	});

	it('shows all 56 weapons and casting staffs on one page in rank order', () => {
		const result = equipmentCatalogPage(
			records,
			{
				view: 'weapons',
				q: '',
				rank: '',
				equipmentClass: ''
			},
			1
		);
		expect(result.records).toHaveLength(56);
		expect([...new Set(result.records.map((record) => record.rank))]).toEqual([
			'F',
			'E',
			'D',
			'C',
			'B',
			'A',
			'S'
		]);
		expect(result.pageCount).toBe(1);
	});

	it('limits individual pages to 24 and clamps the final page without hiding complete sets', () => {
		const filters = { view: 'items' as const, q: '', rank: '', equipmentClass: '' };
		const first = equipmentCatalogPage(records, filters, 1);
		const second = equipmentCatalogPage(records, filters, 2);
		const last = equipmentCatalogPage(records, filters, 999);
		expect(first.total).toBe(91);
		expect(first.records).toHaveLength(24);
		expect(second.records).toHaveLength(24);
		expect(second.records.some((record) => first.records.includes(record))).toBe(false);
		expect(last.page).toBe(4);
		expect(last.records).toHaveLength(19);
		expect(equipmentCatalogPage(records, { ...filters, view: 'sets' }, 1).records).toHaveLength(21);
	});

	it('keeps the full armor family together in type view', () => {
		const filters = { view: 'items' as const, q: '', rank: '', equipmentClass: 'heavy-armor' };
		const result = equipmentCatalogPage(records, filters, 1, 'type');
		expect(result.records).toHaveLength(28);
		const [group] = groupEquipmentCatalog(result.records, 'type');
		expect(group.title).toBe('Heavy Armor');
		expect(group.records).toHaveLength(28);
	});

	it('groups weapons by type and orders each type from F to S', () => {
		const filters = { view: 'weapons' as const, q: '', rank: '', equipmentClass: '' };
		const groups = groupEquipmentCatalog(equipmentCatalogPage(records, filters, 1).records, 'type');
		expect(groups.map((group) => group.title)).toEqual([
			'Axe',
			'Bow',
			'Dagger',
			'Greatsword',
			'Mace',
			'Spear',
			'Staff',
			'Sword'
		]);
		for (const group of groups) {
			expect(group.records.map((record) => record.rank)).toEqual([
				'F',
				'E',
				'D',
				'C',
				'B',
				'A',
				'S'
			]);
		}
	});
});
