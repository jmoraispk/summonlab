import { expect, test } from '@playwright/test';

test('links the four Archive Home cards to their databases and loads their artwork', async ({
	page
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/summonlab/wiki/');
	const home = page.getByRole('main');
	await expect(home.getByRole('heading', { level: 1, name: 'Archive Home' })).toBeVisible();
	const databases = home.getByRole('navigation', { name: 'Wiki databases' });
	await expect(home.getByRole('link')).toHaveCount(4);
	await expect(databases.getByRole('img', { name: 'Sunfall', exact: true })).toBeVisible();
	for (const [name, path] of [
		['Hero Database', 'heroes'],
		['Monster Database', 'creatures/monsters'],
		['Equipment Database', 'mechanics/equipment'],
		['Skills Database', 'mechanics/skills/visual-catalog']
	]) {
		const link = databases.getByRole('link', { name, exact: true });
		const image = link.getByRole('img');
		await image.scrollIntoViewIfNeeded();
		await expect(image).toHaveJSProperty('complete', true);
		expect(
			await image.evaluate((element: HTMLImageElement) => element.naturalWidth)
		).toBeGreaterThan(0);
		await link.press('Enter');
		await expect(page).toHaveURL(`/summonlab/wiki/${path}/`);
		await page.goBack();
	}
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('starts Archive Home with the Library collapsed and opens it for navigation and search', async ({
	page
}) => {
	await page.goto('/summonlab/wiki/');
	const index = page.getByRole('complementary', { name: 'Wiki index' });
	const openGroups = index.locator('.nav-section[open]');
	await expect(openGroups).toHaveCount(0);
	const systems = index
		.locator('details')
		.filter({ has: page.locator('summary').getByText('Systems', { exact: true }) });
	await systems.locator('summary').click();
	await systems.getByRole('link', { name: 'Game system index' }).click();
	await expect(systems).toHaveAttribute('open', '');
	await index.getByRole('link', { name: /Archive home/u }).click();
	await expect(openGroups).toHaveCount(0);
	await index.getByRole('searchbox').fill('Agentic skills');
	await expect(systems.getByRole('link', { name: 'Agentic skills', exact: true })).toBeVisible();
	await index.getByRole('searchbox').fill('');
	await expect(openGroups).toHaveCount(0);
});

for (const width of [1440, 390]) {
	test(`browses static galleries, navigation, and image arrows at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 900 });
		const missing: string[] = [];
		page.on('response', (response) => {
			if (response.status() === 404 && response.url().startsWith('http://127.0.0.1:5189'))
				missing.push(response.url());
		});
		// With both the bucket and GitHub unreachable, the viewer falls back to the local preview.
		await page.route('https://assets.summonlab.ai/**', (route) => route.abort());
		await page.route('https://media.githubusercontent.com/**', (route) => route.abort());
		await page.goto('/summonlab/wiki/creatures/monsters/', { waitUntil: 'networkidle' });
		const opener = page.getByRole('button', { name: 'Enlarge Brute, Normal affinity' });
		await opener.click();
		await page.getByRole('button', { name: 'Next image', exact: true }).click();
		await expect(page.getByRole('dialog', { name: 'Hill Giant, Normal affinity' })).toBeVisible();
		await expect(page.getByRole('dialog').getByRole('img')).toHaveAttribute(
			'src',
			/^\/summonlab\/runtime\//
		);
		await expect(
			page.getByRole('dialog').getByRole('link', { name: 'Open original image' })
		).toHaveCount(0);
		await expect(page.getByRole('dialog')).not.toContainText(
			'Zoom in, then scroll to inspect details'
		);
		await page.mouse.click(1, 1);
		await expect(page.getByRole('dialog')).not.toBeVisible();
		await expect(opener).toBeFocused();
		if (width === 390) await page.getByRole('button', { name: 'Open index' }).click();
		const index = page.getByRole('complementary', { name: 'Wiki index' });
		const shortcuts = index.getByRole('navigation', { name: 'Wiki shortcuts' });
		await expect(shortcuts.getByRole('link', { name: /Hero Database/ })).toHaveAttribute(
			'href',
			'/summonlab/wiki/heroes'
		);
		await shortcuts.getByRole('link', { name: 'Equipment Database' }).click();
		await expect(page).toHaveURL('/summonlab/wiki/mechanics/equipment/');
		await expect(page.getByRole('heading', { level: 1, name: 'Equipment Database' })).toBeVisible();
		const armor = page.getByRole('region', { name: 'Armor', exact: true });
		const weapons = page.getByRole('region', { name: 'Weapons', exact: true });
		const perRank = page.getByRole('button', { name: 'Show per rank' });
		const perType = page.getByRole('button', { name: 'Show per type' });
		await expect(perRank).toHaveAttribute('aria-pressed', 'true');
		await expect(armor.locator('.equipment-card')).toHaveCount(21);
		await expect(armor.getByRole('img').first()).toHaveJSProperty('naturalHeight', 768);
		await perType.press('Enter');
		await expect(perType).toHaveAttribute('aria-pressed', 'true');
		const heavyArmor = armor.getByRole('region', { name: 'Heavy Armor', exact: true });
		const daggers = weapons.getByRole('region', { name: 'Dagger', exact: true });
		await expect(heavyArmor.locator('.equipment-card')).toHaveCount(7);
		await expect(daggers.locator('.equipment-card')).toHaveCount(7);
		await expect(daggers.locator('.class-label').first()).toContainText('Rank F');
		await expect(daggers.locator('.class-label').last()).toContainText('Rank S');
		await armor.getByRole('button', { name: 'Individual items' }).press('Enter');
		await expect(heavyArmor.locator('.equipment-card')).toHaveCount(28);
		await perRank.click();
		await expect(armor.getByRole('region', { name: 'Rank F', exact: true })).toBeVisible();
		await expect(armor.locator('.equipment-card')).toHaveCount(24);
		await expect(armor.getByRole('status')).toContainText('91 individual items');
		await page
			.getByRole('navigation', { name: 'Equipment sections' })
			.getByRole('link', {
				name: 'Weapons'
			})
			.click();
		await expect(page).toHaveURL(/#weapons$/u);
		await expect(weapons.getByRole('heading', { level: 2, name: 'Weapons' })).toBeInViewport();
		await expect(weapons.locator('.equipment-card')).toHaveCount(56);
		await expect(weapons.getByRole('heading', { name: 'Rank S', exact: true })).toBeVisible();
		await expect(weapons.getByRole('button', { name: 'Next page' })).toHaveCount(0);
		await weapons.getByLabel('Equipment class').selectOption('greatsword');
		await expect(weapons.getByRole('status')).toContainText('7 weapons');
		await expect(weapons.getByRole('img').first()).toHaveJSProperty('naturalWidth', 512);
		const greatswordImage = weapons.getByRole('button', { name: /^Enlarge .*Greatsword/u }).first();
		await greatswordImage.click();
		const equipmentViewer = page.getByRole('dialog');
		await equipmentViewer.getByRole('button', { name: 'Zoom in' }).click();
		await expect(equipmentViewer.getByRole('status')).toHaveText('150%');
		await equipmentViewer.getByRole('button', { name: 'Next image' }).click();
		await expect(equipmentViewer.locator('.gallery-position')).toHaveText('2 / 7');
		await expect(equipmentViewer.getByRole('img')).toHaveJSProperty('naturalWidth', 512);
		await page.keyboard.press('Escape');
		await expect(greatswordImage).toBeFocused();
		if (width === 390) await page.getByRole('button', { name: 'Open index' }).click();
		await shortcuts.getByRole('link', { name: 'Skills Database' }).click();
		await expect(page).toHaveURL('/summonlab/wiki/mechanics/skills/visual-catalog/');
		await expect(page.locator('.skill-catalog img').first()).toHaveJSProperty('naturalWidth', 512);
		const skills = page.getByRole('region', { name: 'Skill visual catalog' });
		await expect(skills.getByRole('button', { name: 'Show per rank' })).toHaveAttribute(
			'aria-pressed',
			'true'
		);
		await expect(skills.getByRole('heading', { name: 'Rank F', exact: true })).toBeVisible();
		await skills.getByRole('button', { name: 'Show per type' }).press('Enter');
		const blade = skills.getByRole('region', { name: 'Martial · Blade', exact: true });
		const swordsmanship = blade.getByRole('button', { name: 'Enlarge Swordsmanship skill emblem' });
		await swordsmanship.click();
		const skillViewer = page.getByRole('dialog', { name: 'Swordsmanship skill emblem' });
		await expect(skillViewer.getByRole('img')).toHaveJSProperty('naturalWidth', 512);
		await skillViewer.getByRole('button', { name: 'Close image' }).click();
		await expect(swordsmanship).toBeFocused();
		await expect(page.locator('.article-body')).toHaveCount(0);
		if (width === 390) await page.getByRole('button', { name: 'Open index' }).click();
		await index.getByRole('searchbox').fill('Monster bestiary');
		await index.getByRole('link', { name: 'Monster bestiary', exact: true }).last().click();
		await expect(page).toHaveURL(/\/summonlab\/wiki\/creatures\/monsters\/$/);
		expect(missing).toEqual([]);
	});
}

test('filters the complete static hero archive through shared queries and browser history', async ({
	page
}) => {
	await page.goto('/summonlab/wiki/heroes/?q=Asha&collection=prototypes', {
		waitUntil: 'networkidle'
	});
	await expect(page.locator('.portraits article')).toHaveCount(1);
	await expect(page.locator('.portraits')).toContainText('Asha');
	await expect(page.locator('.portraits img')).toHaveJSProperty('naturalWidth', 768);
	await page.goto('/summonlab/wiki/heroes/?collection=candidates&pageSize=24&page=2', {
		waitUntil: 'networkidle'
	});
	await expect(page.locator('.results-heading')).toContainText('Page 2 of 20');
	await page.getByRole('link', { name: 'Next →', exact: true }).first().click();
	await expect(page.locator('.results-heading')).toContainText('Page 3 of 20');
	await page.goBack();
	await expect(page.locator('.results-heading')).toContainText('Page 2 of 20');
	await page.reload({ waitUntil: 'networkidle' });
	await expect(page.locator('.results-heading')).toContainText('Page 2 of 20');
});

test('defaults to the revised shortlist and keeps the full approved roster available', async ({
	page
}) => {
	await page.goto('/summonlab/wiki/heroes/', { waitUntil: 'networkidle' });
	await expect(page.getByLabel('Collection', { exact: true })).toHaveValue('selected');
	await expect(page.getByLabel('Columns')).toHaveValue('3');
	await expect(page.locator('.portraits article')).toHaveCount(23);
	await expect(page.locator('.portraits')).toHaveCSS('grid-template-columns', /^(\S+ ){2}\S+$/u);
	await page.getByRole('link', { name: 'Approved roster', exact: true }).click();
	await expect(page.getByLabel('Collection', { exact: true })).toHaveValue('approved');
	await expect(page.getByLabel('Heroes per page')).toHaveValue('200');
	await expect(page.locator('.portraits article')).toHaveCount(200);
	await expect(page.locator('.portraits img').first()).toHaveJSProperty('naturalWidth', 768);
	await page.getByLabel('Columns').selectOption('4');
	await page.getByRole('link', { name: 'Selected heroes', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Selected heroes', exact: true })).toBeVisible();
	await expect(page.locator('.portraits article')).toHaveCount(23);
	await expect(page.getByLabel('Columns')).toHaveValue('4');
	await page.route('https://assets.summonlab.ai/**', (route) => route.abort());
	await page.route('https://media.githubusercontent.com/**', (route) => route.abort());
	const opener = page.getByRole('button', { name: 'Enlarge Aear Soro portrait' });
	await opener.click();
	const viewer = page.getByRole('dialog');
	await expect(viewer.getByRole('img')).toHaveJSProperty('naturalWidth', 768);
	await viewer.getByRole('button', { name: 'Zoom in' }).click();
	await expect(viewer.getByRole('status')).toHaveText('150%');
	await viewer.getByRole('button', { name: 'Next image' }).click();
	await expect(viewer).toHaveAccessibleName('Ori Loran portrait');
	await page.keyboard.press('Escape');
	await expect(opener).toBeFocused();
});

test('opens legacy redirects directly on static hosting', async ({ page }) => {
	await page.goto('/summonlab/wiki/mechanics/affinities/', { waitUntil: 'networkidle' });
	await expect(page).toHaveURL(/\/summonlab\/wiki\/mechanics\/progression\/affinities\/$/);
	await expect(page.getByRole('heading', { name: 'Affinities', exact: true })).toBeVisible();
	await page.goto('/summonlab/wiki/creatures/monsters/gray-wolf/', { waitUntil: 'networkidle' });
	await expect(page).toHaveURL(/\/summonlab\/wiki\/creatures\/monsters\/wolf-gray-wolf\/$/);
});

test('opens monster originals from the bucket, then GitHub, then the preview', async ({ page }) => {
	// Answer both hosts locally with a 1×1 PNG, so the test never downloads from Git LFS.
	const png = Buffer.from(
		'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
		'base64'
	);
	let bucketUp = true;
	await page.route('https://assets.summonlab.ai/**', (route) =>
		bucketUp ? route.fulfill({ contentType: 'image/png', body: png }) : route.abort()
	);
	await page.route('https://media.githubusercontent.com/**', (route) =>
		route.fulfill({ contentType: 'image/png', body: png })
	);
	await page.goto('/summonlab/wiki/creatures/monsters/', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Enlarge Brute, Normal affinity' }).click();
	await expect(page.getByRole('dialog').getByRole('img')).toHaveAttribute(
		'src',
		/^https:\/\/assets\.summonlab\.ai\/assets\//
	);
	bucketUp = false;
	await page.getByRole('button', { name: 'Next image', exact: true }).click();
	await expect(page.getByRole('dialog', { name: 'Hill Giant, Normal affinity' })).toBeVisible();
	await expect(page.getByRole('dialog').getByRole('img')).toHaveAttribute(
		'src',
		/^https:\/\/media\.githubusercontent\.com\/media\/jmoraispk\/summonlab\/main\/assets\//
	);
});
