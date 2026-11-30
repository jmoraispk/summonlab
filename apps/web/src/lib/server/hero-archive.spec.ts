import { describe, expect, it } from 'vitest';
import { getHeroArchiveData, searchHeroArchive } from './hero-archive';
import { load } from '../../routes/wiki/heroes/+page.server';

describe('public hero archive', () => {
	it('can prerender the complete search index without reading a request URL', async () => {
		const data = await load({
			get url(): URL {
				throw new Error('Static archive data cannot depend on a request URL');
			}
		} as Parameters<typeof load>[0]);
		expect(data).toHaveProperty('index.length', 736);
		expect(data).toHaveProperty('initial.collection', 'selected');
		expect(data).toHaveProperty('initial.columns', '3');
		expect(data).toHaveProperty('initial.heroes.length', 23);
		expect(data).toHaveProperty('initial.pageCount', 1);
		expect(JSON.stringify(data)).not.toMatch(/identitySignature|sha256|targetGitBlob/);
	});
	it('keeps all 736 identities separate from the 200 approved roster', () => {
		const approved = searchHeroArchive(new URLSearchParams('collection=approved'));
		expect(approved.collection).toBe('approved');
		expect(approved.heroes).toHaveLength(200);
		expect(approved.heroes.every((hero) => hero.collection === 'approved')).toBe(true);
		const all = searchHeroArchive(new URLSearchParams('collection=all'));
		expect(all.total).toBe(736);
		expect(all.heroes).toHaveLength(200);
		expect(all.pageCount).toBe(4);
		expect(searchHeroArchive(new URLSearchParams('collection=approved')).total).toBe(200);
		expect(searchHeroArchive(new URLSearchParams('collection=candidates')).total).toBe(471);
		expect(searchHeroArchive(new URLSearchParams('collection=studies')).total).toBe(62);
		expect(searchHeroArchive(new URLSearchParams('collection=prototypes')).total).toBe(3);
	});

	it('finds real names and recorded hair or wardrobe descriptions', () => {
		for (const term of ['Eirar', 'Valu']) {
			const result = searchHeroArchive(new URLSearchParams({ q: term, collection: 'all' }));
			expect(result.heroes.some((hero) => hero.displayName.startsWith(term))).toBe(true);
		}
		expect(searchHeroArchive(new URLSearchParams('collection=all&q=locs')).total).toBeGreaterThan(
			0
		);
		expect(
			searchHeroArchive(new URLSearchParams('collection=all&q=patchwork')).total
		).toBeGreaterThan(0);
		expect(searchHeroArchive(new URLSearchParams('q=impossibleunknownhero')).total).toBe(0);
	});

	it('preserves filters in page links and bounds invalid page input', () => {
		const page = searchHeroArchive(
			new URLSearchParams('collection=candidates&q=locs&page=2&pageSize=24&columns=4')
		);
		expect(page.page).toBe(2);
		expect(page.previousHref).toContain('collection=candidates');
		expect(page.previousHref).toContain('q=locs');
		expect(page.previousHref).toContain('pageSize=24');
		expect(page.previousHref).toContain('columns=4');
		expect(searchHeroArchive(new URLSearchParams('page=-4')).page).toBe(1);
		expect(searchHeroArchive(new URLSearchParams('page=999999')).page).toBe(1);
		const invalid = searchHeroArchive(
			new URLSearchParams('page=NaN&collection=invalid&pageSize=999&columns=10')
		);
		expect(invalid).toMatchObject({ total: 23, pageSize: 200, columns: '3' });
	});

	it('lists the revised 23 in review order with approved master art', () => {
		const selected = searchHeroArchive(new URLSearchParams('collection=selected'));
		expect(selected.total).toBe(23);
		expect(new Set(selected.heroes.map((hero) => hero.heroId)).size).toBe(23);
		expect(selected.heroes[0]?.displayName).toBe('Aear Soro');
		const removedPrefixes = /^(?:halia|raan|zelan|oru|kelan|galar|pera|ulor)-/u;
		expect(selected.heroes.some((hero) => removedPrefixes.test(hero.heroId))).toBe(false);
		expect(selected.heroes.some((hero) => hero.heroId === 'raar-wyren')).toBe(true);
		expect(
			selected.heroes.every(
				(hero) => hero.collection === 'approved' && hero.sourcePath?.endsWith('/summon.png')
			)
		).toBe(true);
	});

	it('links only originals the site still serves, never GitHub', () => {
		const { index } = getHeroArchiveData();
		const kept = index.filter((hero) => hero.originalPath !== null);
		expect(kept).toHaveLength(203);
		expect(kept.every((hero) => hero.originalPath?.startsWith('/runtime/'))).toBe(true);
		expect(
			index
				.filter((hero) => hero.collection === 'candidates' || hero.collection === 'studies')
				.every((hero) => hero.originalPath === null)
		).toBe(true);
		expect(JSON.stringify(index)).not.toContain('githubusercontent');
	});

	it('sends only visible card data to clients, with current approved image bindings', () => {
		const page = searchHeroArchive(new URLSearchParams('collection=approved'));
		expect(
			page.heroes.every((hero) => hero.originalPath?.startsWith('/runtime/summonable-heroes-v1/'))
		).toBe(true);
		expect(JSON.stringify(page)).not.toContain('identitySignature');
		expect(JSON.stringify(page)).not.toContain('sha256');
		expect(JSON.stringify(page)).not.toContain('targetGitBlob');
	});
});
