import { expect, test } from '@playwright/test';

test('browses approved full sets, rank filters, individual pieces, and Greatsword artwork', async ({
	page
}) => {
	await page.goto('/wiki/mechanics/equipment', { waitUntil: 'networkidle' });
	const gallery = page.getByRole('region', { name: 'Armor', exact: true });
	await expect(gallery).toBeVisible();
	await expect(page.locator('main h1')).toHaveCount(1);
	await expect(gallery.locator('.equipment-card')).toHaveCount(21);
	await expect(
		gallery.getByRole('heading', { name: 'Bronze Heavy Armor · Complete Set', exact: true })
	).toBeVisible();
	await gallery.getByLabel('Rank', { exact: true }).selectOption('S');
	await expect(gallery.locator('.equipment-card')).toHaveCount(3);
	await gallery.getByLabel('Search armor').fill('fateweave');
	await expect(gallery.locator('.equipment-card')).toHaveCount(1);
	await expect(
		gallery.getByRole('heading', { name: 'Fateweave Robes · Complete Set', exact: true })
	).toBeVisible();
	await gallery.getByRole('button', { name: 'Head', exact: true }).click();
	await expect(gallery.getByLabel('Search armor')).toHaveValue('Fateweave Robes · Head');
	await expect(
		gallery.getByRole('heading', { name: 'Fateweave Robes · Head', exact: true })
	).toBeVisible();
	await gallery.getByRole('button', { name: 'Clear filters', exact: true }).click();
	await expect(gallery.locator('.equipment-card')).toHaveCount(24);
	await gallery.getByRole('button', { name: 'Next page', exact: true }).click();
	await expect(gallery.getByText('Page 2 of 4', { exact: true })).toBeVisible();
	const weapons = page.getByRole('region', { name: 'Weapons', exact: true });
	const weaponSearch = weapons.getByLabel('Search weapons');
	await weaponSearch.fill('fateweave');
	await expect(
		weapons.getByText('No equipment matches these filters.', { exact: false })
	).toBeVisible();
	await weapons.getByRole('button', { name: 'Clear search' }).click();
	await expect(weaponSearch).toBeFocused();
	await weaponSearch.fill('greatsword');
	await expect(weapons.locator('.equipment-card')).toHaveCount(7);
	await expect(gallery.getByText('Page 2 of 4', { exact: true })).toBeVisible();
	await expect(
		weapons.getByText('Approved artwork · gameplay integration pending', { exact: true })
	).toHaveCount(0);
	await expect(weapons.getByRole('link', { name: 'Original approved PNG' })).toHaveCount(0);
	const png = Buffer.from(
		'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
		'base64'
	);
	await page.route('**/assets/equipment/approved/two-handed-greatsword-v1/**/*.png', (route) =>
		route.fulfill({ contentType: 'image/png', body: png })
	);
	const opener = weapons.getByRole('button', { name: /^Enlarge .*Greatsword/u }).first();
	await opener.click();
	const viewer = page.getByRole('dialog');
	await expect(viewer.getByRole('img')).toHaveAttribute(
		'src',
		/\/two-handed-greatsword-v1\/.*\.png$/u
	);
	await expect(viewer.getByRole('img')).toHaveJSProperty('naturalWidth', 1);
	await page.keyboard.press('Escape');
	await expect(opener).toBeFocused();
	const images = weapons.locator('img');
	for (const image of await images.all()) {
		await image.scrollIntoViewIfNeeded();
		await expect(image).toHaveJSProperty('naturalWidth', 512);
	}
	const rules = page.locator('details').filter({ hasText: 'Equipment rules and reference' });
	await expect(rules).not.toHaveAttribute('open');
	await rules.locator('summary').click();
	await expect(rules.getByRole('link', { name: 'Armor and shields' })).toBeVisible();
});

test('keeps equipment controls and cards inside a phone viewport', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/wiki/mechanics/equipment', { waitUntil: 'networkidle' });
	const gallery = page.getByRole('region', { name: 'Armor', exact: true });
	await expect(gallery.locator('.equipment-card')).toHaveCount(21);
	await gallery.getByRole('button', { name: 'Individual items', exact: true }).click();
	await expect(gallery.locator('.equipment-card')).toHaveCount(24);
	await expect
		.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
		.toBe(true);
});

test('reveals a selected set piece after browsing to the bottom on a phone', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/wiki/mechanics/equipment', { waitUntil: 'networkidle' });
	const gallery = page.getByRole('region', { name: 'Armor', exact: true });
	await gallery.getByRole('button', { name: 'Boots', exact: true }).last().click();
	await expect(
		gallery.getByRole('heading', { name: 'Fateweave Robes · Boots', exact: true })
	).toBeInViewport();
	await expect(gallery.locator('.result-count')).toBeFocused();
});

test('reveals the next equipment page from its first card on a phone', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/wiki/mechanics/equipment', { waitUntil: 'networkidle' });
	const gallery = page.getByRole('region', { name: 'Armor', exact: true });
	await gallery.getByRole('button', { name: 'Individual items', exact: true }).click();
	await gallery.getByRole('button', { name: 'Next page', exact: true }).click();
	await expect(gallery.locator('.equipment-card').first()).toBeInViewport();
	await expect(gallery.locator('.result-count')).toBeFocused();
});
