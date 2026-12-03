import { expect, test } from '@playwright/test';

const campaignSeed = 'village-shell-19aa1947-bcad-4fab-b2f8-e0e34a9b7eb3';

test('announces an objective that completes while the player watches', async ({
	page,
	request
}) => {
	const creation = await request.post('/api/campaigns', {
		data: { seed: campaignSeed, controlMode: 'wait' }
	});
	expect(creation.status()).toBe(201);
	const { campaign } = (await creation.json()) as { campaign: { runId: string } };
	for (const [index, ordinal] of [1, 2, 3].entries()) {
		const summon = await request.post(`/api/campaigns/${campaign.runId}/summons`, {
			data: { ordinal, expectedSummonedHeroCount: index }
		});
		expect(summon.ok()).toBe(true);
	}
	const view = (await (await request.get(`/api/campaigns/${campaign.runId}`)).json()) as {
		heroes: ReadonlyArray<{ draft: { manifest: { characterId: string } } }>;
	};
	for (const hero of view.heroes) {
		const conversation = await request.post(`/api/runs/${campaign.runId}/conversations`, {
			data: {
				targetHeroId: hero.draft.manifest.characterId,
				kind: 'ask',
				exactText: 'What do you need before we enter the tower?',
				tone: 'reassuring',
				delivery: 'private',
				orderIntent: null
			}
		});
		expect(conversation.ok()).toBe(true);
	}
	expect(
		(await request.post(`/api/campaigns/${campaign.runId}/onboarding`, { data: { step: 3 } })).ok()
	).toBe(true);
	expect((await request.post(`/api/runs/${campaign.runId}/arrive`, { data: {} })).ok()).toBe(true);

	await page.goto('/village');
	await expect(page.getByTestId('city-screen')).toBeVisible();
	const announcement = page.getByTestId('objective-complete');
	await expect(announcement).toHaveCount(0);

	expect(
		(
			await request.post(`/api/runs/${campaign.runId}/first-ember`, {
				data: { action: 'recover' }
			})
		).ok()
	).toBe(true);
	await expect(announcement).toContainText('Recover the First Ember', { timeout: 20_000 });
	await expect(announcement).toContainText('Next:');
	await announcement.getByRole('button', { name: 'Dismiss objective update' }).click();
	await expect(announcement).toHaveCount(0);

	await page.reload();
	await expect(page.getByTestId('city-screen')).toBeVisible();
	await expect(announcement).toHaveCount(0);
});
