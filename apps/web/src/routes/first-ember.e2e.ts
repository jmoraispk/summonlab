import { expect, test } from '@playwright/test';

const campaignSeed = 'village-shell-19aa1947-bcad-4fab-b2f8-e0e34a9b7eb3';

test('binds the recovered First Ember from the Village', async ({ page, request }) => {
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
	expect(
		(
			await request.post(`/api/runs/${campaign.runId}/first-ember`, {
				data: { action: 'recover' }
			})
		).ok()
	).toBe(true);

	await page.goto('/village');
	const choice = page.getByTestId('first-ember-choice');
	await expect(choice.getByRole('heading', { name: 'Choose what the Ember powers' })).toBeVisible();

	await choice.getByRole('button', { name: 'Decide later' }).click();
	await expect(choice).toHaveCount(0);
	await page.getByTestId('first-ember-reopen').click();

	await choice.locator('[data-ember-option="kitchen"]').click();
	await expect(choice.locator('[data-ember-option="kitchen"]')).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await choice.getByRole('button', { name: 'Power the Kitchen' }).click();

	const result = page.getByTestId('first-ember-result');
	await expect(
		result.getByRole('heading', { name: 'The First Ember now powers the Kitchen.' })
	).toBeVisible();
	await expect(result.getByRole('listitem')).toHaveCount(3);
	await result.getByRole('button', { name: 'Close' }).click();
	await expect(result).toHaveCount(0);

	await page.goto('/missions');
	await expect(page.getByText('The Ember now powers the kitchen.')).toBeVisible();
	await expect(page.getByTestId('missions-all-done')).toHaveCount(0);

	// Entering the Tower finishes the last open objective; Missions then says what to do next.
	expect(
		(
			await request.post(`/api/runs/${campaign.runId}/tower/start`, {
				data: { floorId: 'tower-floor-01' }
			})
		).ok()
	).toBe(true);
	await page.reload();
	const allDone = page.getByTestId('missions-all-done');
	await expect(allDone).toBeVisible();
	await expect(allDone.getByRole('link', { name: /Go to the Tower/u })).toHaveAttribute(
		'href',
		'/tower'
	);
	await expect(page.getByTestId('missions-count')).toHaveText(
		'Campaign objectives · 6 of 6 complete · 1 not open yet'
	);
});
