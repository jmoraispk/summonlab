import archive from '../../../../../docs/readme-gallery/hero-archive.json';
import roster from '../../../../../assets/heroes/approved/summonable-roster-v1/catalog.json';
import { searchHeroArchive as searchIndex, type HeroArchiveEntry } from '$lib/hero-archive';

const approvedPortraits = new Map(
	roster.entries.map((hero) => [hero.heroId, hero.visuals.summon.file])
);
const index: HeroArchiveEntry[] = archive.heroes.map((hero) => {
	const originalPath = ('keptPath' in hero.source ? hero.source.keptPath : undefined) ?? null;
	return {
		heroId: hero.heroId,
		displayName: hero.displayName,
		collection: hero.collection,
		status: hero.status,
		originalPath,
		sourcePath:
			hero.collection === 'approved' ? (approvedPortraits.get(hero.heroId) ?? null) : null,
		thumbnail: hero.thumbnail.path,
		width: originalPath ? hero.thumbnail.sourceWidth : hero.thumbnail.width,
		height: originalPath ? hero.thumbnail.sourceHeight : hero.thumbnail.height,
		search:
			`${hero.displayName} ${hero.heroId} ${JSON.stringify(hero.identity?.hair ?? '')} ${JSON.stringify(hero.identity?.wardrobe ?? '')}`.toLowerCase()
	};
});

export function searchHeroArchive(params: URLSearchParams) {
	return searchIndex(index, params);
}

export function getHeroArchiveData() {
	return { index, initial: searchHeroArchive(new URLSearchParams()) };
}
