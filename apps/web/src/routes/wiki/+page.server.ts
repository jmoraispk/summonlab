import { base } from '$app/paths';
import { assetUrl } from '$lib/asset-url';
import { getEquipmentWikiCatalog } from '$lib/server/equipment-wiki-catalog';
import { searchHeroArchive } from '$lib/server/hero-archive';
import { getMonsterVisualEntry } from '$lib/server/monster-database';
import { getSkillVisualCatalog } from '$lib/server/skill-visual-catalog';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
	const { heroes } = searchHeroArchive(
		new URLSearchParams({ collection: 'approved', q: 'aear-soro' })
	);
	const hero = heroes[0];
	const heroPath = hero && (hero.originalPath ?? hero.thumbnail);
	const monster = getMonsterVisualEntry('monster.giant-stone-giant');
	const monsterImage = monster?.variants.find((variant) => variant.affinity === 'normal');
	const armor = getEquipmentWikiCatalog().find(
		(record) => record.assetKey === 'equipment-v1-f-bronze-heavy-armor-set-reference'
	);
	const skill = getSkillVisualCatalog().find(
		(record) => record.targetId === 'magical:elemental:where-all-rivers-end'
	);

	return {
		artwork: {
			heroes:
				hero && heroPath
					? {
							src: assetUrl(heroPath, `${base}${heroPath}`),
							alt: hero.displayName,
							width: hero.width,
							height: hero.height
						}
					: null,
			monsters:
				monster && monsterImage
					? {
							src: monsterImage.thumbnailPath,
							alt: monster.name,
							width: monsterImage.width,
							height: monsterImage.height
						}
					: null,
			equipment: armor
				? {
						src: armor.image.publicPath,
						alt: armor.name,
						width: armor.image.width,
						height: armor.image.height
					}
				: null,
			skills: skill
				? {
						src: skill.image.publicPath,
						alt: skill.name,
						width: skill.image.width,
						height: skill.image.height
					}
				: null
		}
	};
};
