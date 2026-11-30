import type { EquipmentWikiRecord } from '$lib/server/equipment-wiki-catalog';

export const EQUIPMENT_RANKS = ['F', 'E', 'D', 'C', 'B', 'A', 'S'] as const;
export const EQUIPMENT_PAGE_SIZE = 24;
type EquipmentRank = (typeof EQUIPMENT_RANKS)[number];
export const EQUIPMENT_RANK_NAMES: Record<EquipmentRank, string> = {
	F: 'Common',
	E: 'Uncommon',
	D: 'Rare',
	C: 'Epic',
	B: 'Mythic',
	A: 'Fabled',
	S: 'Legendary'
};
export type EquipmentCatalogGrouping = 'rank' | 'type';

export interface EquipmentCatalogFilters {
	view: 'sets' | 'items' | 'weapons';
	q: string;
	rank: string;
	equipmentClass: string;
}

interface EquipmentCatalogGroup {
	id: string;
	title: string;
	rarity?: string;
	records: EquipmentWikiRecord[];
}

export function groupEquipmentCatalog(
	records: readonly EquipmentWikiRecord[],
	grouping: EquipmentCatalogGrouping
): readonly EquipmentCatalogGroup[] {
	if (grouping === 'rank') {
		return EQUIPMENT_RANKS.map((rank) => ({
			id: `rank-${rank}`,
			title: `Rank ${rank}`,
			rarity: EQUIPMENT_RANK_NAMES[rank],
			records: records.filter((record) => record.rank === rank)
		})).filter((group) => group.records.length);
	}

	const groups = new Map<string, EquipmentCatalogGroup>();
	for (const record of records) {
		let group = groups.get(record.equipmentClass);
		if (!group) {
			group = { id: `type-${record.equipmentClass}`, title: record.className, records: [] };
			groups.set(record.equipmentClass, group);
		}
		group.records.push(record);
	}
	return [...groups.values()].sort((left, right) => left.title.localeCompare(right.title, 'en-US'));
}

export function equipmentCatalogView(record: EquipmentWikiRecord): EquipmentCatalogFilters['view'] {
	if (record.role === 'armor-set-reference') return 'sets';
	return record.slot || record.equipmentClass === 'shield' ? 'items' : 'weapons';
}

export function filterEquipmentCatalog(
	records: readonly EquipmentWikiRecord[],
	filters: EquipmentCatalogFilters
): readonly EquipmentWikiRecord[] {
	const terms = filters.q.trim().toLowerCase().split(/\s+/u).filter(Boolean);
	return records
		.filter((record) => {
			if (equipmentCatalogView(record) !== filters.view) return false;
			if (filters.rank && record.rank !== filters.rank) return false;
			if (filters.equipmentClass && record.equipmentClass !== filters.equipmentClass) return false;
			const searchable = `${record.name} ${record.rank} ${record.assetKey}`.toLowerCase();
			return terms.every((term) => searchable.includes(term));
		})
		.sort(
			(left, right) =>
				EQUIPMENT_RANKS.indexOf(left.rank as EquipmentRank) -
				EQUIPMENT_RANKS.indexOf(right.rank as EquipmentRank)
		);
}

export function equipmentCatalogPage(
	records: readonly EquipmentWikiRecord[],
	filters: EquipmentCatalogFilters,
	requestedPage: number,
	grouping: EquipmentCatalogGrouping = 'rank'
): { records: readonly EquipmentWikiRecord[]; total: number; page: number; pageCount: number } {
	const matching = filterEquipmentCatalog(records, filters);
	if (filters.view !== 'items' || grouping === 'type') {
		return { records: matching, total: matching.length, page: 1, pageCount: 1 };
	}
	const pageCount = Math.max(1, Math.ceil(matching.length / EQUIPMENT_PAGE_SIZE));
	const page = Math.min(pageCount, Math.max(1, Math.trunc(requestedPage) || 1));
	return {
		records: matching.slice((page - 1) * EQUIPMENT_PAGE_SIZE, page * EQUIPMENT_PAGE_SIZE),
		total: matching.length,
		page,
		pageCount
	};
}
