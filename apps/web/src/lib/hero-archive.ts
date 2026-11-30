import { SELECTED_HERO_IDS } from './hero-archive-selection';

export type HeroArchiveEntry = {
	heroId: string;
	displayName: string;
	collection: string;
	status: string;
	/** Root-relative path of the retained display portrait. */
	originalPath: string | null;
	/** Repository path of the approved master portrait. */
	sourcePath: string | null;
	thumbnail: string;
	width: number;
	height: number;
	search: string;
};

export const HERO_PAGE_SIZES = [24, 48, 100, 200] as const;
export const HERO_COLUMNS = ['auto', '1', '2', '3', '4', '5', '6'] as const;
export const HERO_DEFAULT_COLLECTION = 'selected';
export const HERO_DEFAULT_COLUMNS = '3';
const selectedOrder = new Map<string, number>(SELECTED_HERO_IDS.map((id, index) => [id, index]));
const collections = [
	{ id: 'selected', label: 'Selected heroes', count: SELECTED_HERO_IDS.length },
	{ id: 'approved', label: 'Approved roster', count: 200 },
	{ id: 'all', label: 'All collections', count: 736 },
	{ id: 'candidates', label: 'Historical candidates', count: 471 },
	{ id: 'studies', label: 'Earlier studies and playtests', count: 62 },
	{ id: 'prototypes', label: 'Combat prototypes', count: 3 }
];

export function searchHeroArchive(index: HeroArchiveEntry[], params: URLSearchParams) {
	const query = (params.get('q') ?? '').trim().slice(0, 160);
	const collection =
		collections.find((entry) => entry.id === params.get('collection'))?.id ??
		HERO_DEFAULT_COLLECTION;
	const pageSize = HERO_PAGE_SIZES.find((size) => String(size) === params.get('pageSize')) ?? 200;
	const columns =
		HERO_COLUMNS.find((choice) => choice === params.get('columns')) ?? HERO_DEFAULT_COLUMNS;
	const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
	const matches = index.filter(
		(hero) =>
			(collection === 'all' ||
				hero.collection === collection ||
				(collection === 'selected' &&
					hero.collection === 'approved' &&
					selectedOrder.has(hero.heroId))) &&
			terms.every((term) => hero.search.includes(term))
	);
	if (collection === 'selected') {
		matches.sort(
			(left, right) => selectedOrder.get(left.heroId)! - selectedOrder.get(right.heroId)!
		);
	}
	const pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
	const requestedPage = Number(params.get('page') ?? 1);
	const page = Number.isFinite(requestedPage)
		? Math.max(1, Math.min(pageCount, Math.floor(requestedPage)))
		: 1;
	const pageHref = (number: number) => {
		const params = new URLSearchParams();
		if (query) params.set('q', query);
		params.set('collection', collection);
		if (pageSize !== 200) params.set('pageSize', String(pageSize));
		if (columns !== HERO_DEFAULT_COLUMNS) params.set('columns', columns);
		params.set('page', String(number));
		return `?${params}`;
	};
	return {
		query,
		collection,
		collections,
		pageSize,
		columns,
		page,
		pageCount,
		total: matches.length,
		first: matches.length ? (page - 1) * pageSize + 1 : 0,
		last: Math.min(page * pageSize, matches.length),
		previousHref: page > 1 ? pageHref(page - 1) : null,
		nextHref: page < pageCount ? pageHref(page + 1) : null,
		heroes: matches.slice((page - 1) * pageSize, page * pageSize).map((hero) => ({
			heroId: hero.heroId,
			displayName: hero.displayName,
			collection: hero.collection,
			status: hero.status,
			originalPath: hero.originalPath,
			sourcePath: hero.sourcePath,
			thumbnail: hero.thumbnail,
			width: hero.width,
			height: hero.height
		}))
	};
}
