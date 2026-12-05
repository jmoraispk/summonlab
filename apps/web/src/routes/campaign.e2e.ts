import { randomUUID } from 'node:crypto';

import { expect, test } from '@playwright/test';

test('enters the canonical Village and summons the first company in place', async ({
	page,
	request
}) => {
	test.setTimeout(180_000);
	await page.setViewportSize({ width: 1440, height: 1000 });
	await page.addInitScript(() => {
		localStorage.setItem(
			'summonlab.player-settings.v2',
			JSON.stringify({
				motion: 'reduced',
				textScale: 'standard',
				controlMode: 'wait',
				sound: 'muted',
				soundCaptions: true
			})
		);
	});
	const creation = await request.post('/api/campaigns', {
		data: { seed: `campaign-e2e-${randomUUID()}`, controlMode: 'wait' }
	});
	expect(creation.status()).toBe(201);
	const { campaign, resumePath } = (await creation.json()) as {
		campaign: { runId: string };
		resumePath: string;
	};
	const campaignViewResponse = await request.get(`/api/campaigns/${campaign.runId}`);
	expect(campaignViewResponse.ok()).toBe(true);
	const campaignView = (await campaignViewResponse.json()) as {
		heroes: ReadonlyArray<{ draft: { manifest: { characterId: string } } }>;
	};
	const secondHeroId = campaignView.heroes[1]!.draft.manifest.characterId;

	const unsummonedAction = await request.post(`/api/runs/${campaign.runId}/city-actions`, {
		data: { action: 'rest', heroId: secondHeroId, expectedVersion: 0 }
	});
	expect(unsummonedAction.status()).toBe(409);
	expect((await unsummonedAction.json()).message).toBe('The requested hero has not been summoned.');
	const unsummonedConversation = await request.post(`/api/runs/${campaign.runId}/conversations`, {
		data: {
			targetHeroId: secondHeroId,
			kind: 'ask',
			exactText: 'What do you remember?',
			tone: 'reassuring',
			delivery: 'private',
			orderIntent: null
		}
	});
	expect(unsummonedConversation.status()).toBe(409);
	expect((await unsummonedConversation.json()).message).toBe(
		'The requested hero has not been summoned.'
	);

	await page.goto(resumePath);
	await expect(page).toHaveURL('/village');
	await expect(page.getByTestId('city-screen')).toBeVisible();
	await expect(page.getByTestId('campaign-onboarding')).toHaveCount(0);
	await expect(page.getByTestId('city-scene-resident')).toHaveCount(0);
	const nextPlace = page.getByTestId('city-facility-label').filter({
		has: page.getByTestId('city-next-place')
	});
	await expect(nextPlace).toHaveAttribute('data-facility', 'summoning-circle');
	const dismissReturnSummary = async () => {
		const continueButton = page.getByRole('button', { name: 'Continue to settlement' });
		if (await continueButton.isVisible()) await continueButton.click();
	};
	const captureDirectory = process.env.CAPTURE_DIRECT_VILLAGE_SUMMON_DIR;
	const destinations = page
		.getByRole('navigation', { name: 'City destinations' })
		.getByRole('link');
	await expect(destinations).toHaveCount(5);
	await expect(destinations.filter({ hasText: 'Residents' })).toHaveAttribute(
		'aria-disabled',
		'true'
	);
	const nextStep = page.getByTestId('next-step');
	await expect(nextStep).toContainText('call your first hero');
	if (captureDirectory) {
		await page.screenshot({ path: `${captureDirectory}/village-desktop.png`, fullPage: true });
		await page.getByRole('button', { name: 'Enter Summoning House' }).click();
		await expect(page.getByRole('dialog', { name: 'Summoning House' })).toBeVisible();
		await page.screenshot({
			path: `${captureDirectory}/summoning-house-desktop.png`,
			fullPage: true
		});
		await page.getByRole('button', { name: 'Close Summoning House' }).click();

		await page.setViewportSize({ width: 390, height: 844 });
		await expect(destinations).toHaveCount(5);
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
		).toBe(true);
		await page.screenshot({ path: `${captureDirectory}/village-phone.png`, fullPage: true });
		await page.getByRole('button', { name: 'Enter Summoning House' }).click();
		await expect(page.getByRole('dialog', { name: 'Summoning House' })).toBeVisible();
		await page.screenshot({
			path: `${captureDirectory}/summoning-house-phone.png`,
			fullPage: true
		});
		await page.getByRole('button', { name: 'Close Summoning House' }).click();
		await page.setViewportSize({ width: 1440, height: 1000 });
	}

	for (let ordinal = 1; ordinal <= 3; ordinal += 1) {
		if (ordinal === 1) {
			await nextStep.getByRole('button', { name: 'Open the Summoning House' }).click();
		} else {
			await expect(nextStep).toContainText(
				`${ordinal - 1} ${ordinal === 2 ? 'hero has' : 'heroes have'} arrived`
			);
			await page.getByRole('button', { name: 'Enter Summoning House' }).click();
		}
		const house = page.getByRole('dialog', { name: 'Summoning House' });
		await expect(house).toBeVisible();
		await house.getByRole('button', { name: 'Summon next hero' }).click();
		await expect(page.getByTestId('summon-reveal')).toHaveAttribute('data-phase', 'complete', {
			timeout: 15_000
		});
		await expect(
			house.getByRole('button', {
				name: ordinal < 3 ? /^Summon next hero/u : 'Ask your first questions'
			})
		).toBeVisible();
		await house.getByRole('button', { name: 'Return to Village' }).click();
		await expect(page.getByTestId('city-scene-resident')).toHaveCount(ordinal);
		await page.reload();
		await dismissReturnSummary();
		await expect(page.getByTestId('city-scene-resident')).toHaveCount(ordinal);
	}

	await dismissReturnSummary();
	await page.getByRole('button', { name: 'Enter Summoning House' }).click();
	const house = page.getByRole('dialog', { name: 'Summoning House' });
	for (let answered = 1; answered <= 3; answered += 1) {
		const unanswered = house.getByRole('button', { name: /Ask .* first question/u }).first();
		await unanswered.click();
		await expect(house.getByText('Answered', { exact: true })).toHaveCount(answered);
	}
	await house.getByRole('button', { name: 'Finish introductions' }).click();
	await expect(house).toHaveCount(0);
	await expect(nextPlace).toHaveAttribute('data-facility', 'tower-portal');
	await expect(destinations.and(page.locator('[aria-disabled="true"]'))).toHaveCount(0);
	await expect(page.getByTestId('city-scene-resident')).toHaveCount(3);
	// Most heroes have no approved Village art yet. Their labeled marker still opens the quick view.
	const namedMarker = page.locator('button.missing-art[data-testid="city-scene-resident"]').first();
	if ((await namedMarker.count()) > 0) {
		const markedName = (await namedMarker.locator('strong').innerText()).trim();
		await expect(namedMarker).toContainText('Resident art unavailable');
		await namedMarker.click();
		const markedQuickView = page.getByTestId('resident-quick-view');
		await expect(markedQuickView).toContainText(markedName);
		await expect(markedQuickView.getByRole('button', { name: 'Rest' })).toBeVisible();
		await page.getByRole('button', { name: `Close ${markedName} quick view` }).click();
		await expect(markedQuickView).toHaveCount(0);
	}
	await expect(nextStep.getByRole('link', { name: /Go to the Tower/u })).toBeVisible();

	await page
		.getByRole('navigation', { name: 'City destinations' })
		.getByRole('link', { name: 'Tower' })
		.click();
	await expect(page).toHaveURL('/tower');
	await expect(page.getByTestId('tower-screen')).toBeVisible();
	// Floor 01's card lists what its map holds, matching what extraction pays.
	await expect(page.locator('[data-floor="1"]')).toContainText('Company experience ×25');
	await expect(page.locator('[data-floor="1"]')).not.toContainText('Party Experience');
	await expect(page.getByRole('heading', { name: 'Choose a floor' })).toBeVisible();
	await expect(page.locator('[data-floor]')).toHaveCount(5);
	// Later floors say plainly that they are closed, not that clearing Floor 01 opens them.
	await expect(page.locator('[data-floor="1"] [data-status]')).toHaveText('Open');
	await expect(page.locator('[data-floor="2"] [data-status]')).toHaveText('Not open yet');
	await expect(page.locator('[data-floor="2"]')).toContainText(
		'Only Floor 01 can be explored for now.'
	);
	await page.locator('[data-floor="1"]').getByRole('button', { name: 'Explore' }).click();
	await expect(page.getByRole('heading', { name: /The Unlit Muster/u })).toBeVisible();
	await expect(page.locator('[data-position-tile="f001-r016-c005"]')).toBeVisible();
	// The expedition panel names the goal, then points back to the exit once it is done.
	const goal = page.getByTestId('tower-goal');
	await expect(goal).toHaveAttribute('data-goal-state', 'find');
	await expect(goal).toContainText('Recover the First Ember');

	await page.reload();
	await expect(page.locator('[data-position-tile="f001-r016-c005"]')).toBeVisible();
	await page.locator('[data-tile-id="f001-r011-c005"]').click();
	await expect(page.locator('[data-position-tile="f001-r013-c005"]')).toBeVisible();
	await page.locator('[data-tile-id="f001-r008-c005"]').click();
	await expect(page.locator('[data-position-tile="f001-r008-c005"]')).toBeVisible();
	await page.locator('[data-tile-id="f001-r005-c005"]').click();
	await expect(page.getByRole('heading', { name: /Opposition in/u })).toBeVisible();
	// The fight briefing names the enemies the floor card listed as known opposition.
	await expect(page.getByRole('list', { name: 'Enemies' })).toHaveText('Goblin Chain Watch ×2');
	await expect(page.locator('[data-encounter-tile="f001-r005-c005"]')).toBeVisible();
	await page.getByRole('button', { name: 'Start automated fight' }).click();
	const automatedStage = page.getByTestId('realtime-combat-pixi-host');
	await expect(automatedStage).toBeVisible();
	await expect(automatedStage).toHaveAttribute(
		'data-party-ids',
		campaignView.heroes
			.slice(0, 3)
			.map((hero) => hero.draft.manifest.characterId)
			.join(',')
	);
	await expect(page.locator('[data-position-tile="f001-r005-c005"]')).toBeVisible({
		timeout: 60_000
	});

	await page.locator('[data-tile-id="f001-r001-c005"]').click();
	await expect(page.getByRole('heading', { name: /Opposition in/u })).toBeVisible();
	await expect(page.locator('[data-encounter-tile="f001-r001-c005"]')).toBeVisible();
	await page.getByRole('button', { name: 'Start automated fight' }).click();
	await expect(page.locator('[data-position-tile="f001-r001-c005"]')).toBeVisible({
		timeout: 60_000
	});
	await page.locator('[data-tile-id="f001-r000-c005"]').click();
	await expect(page.locator('[data-position-tile="f001-r000-c005"]')).toBeVisible();
	await expect(goal).toHaveAttribute('data-goal-state', 'return');
	await expect(page.locator('[data-tile-id="f001-r016-c005"]')).toHaveClass(/\bexit\b/u);

	for (const tileId of ['f001-r005-c005', 'f001-r010-c005', 'f001-r015-c005', 'f001-r016-c005']) {
		await page.locator(`[data-tile-id="${tileId}"]`).click();
	}
	await page.getByRole('button', { name: 'Extract to Village' }).click();
	await expect(page.getByRole('heading', { name: /returned to Hearth 01/u })).toBeVisible();
	await expect(page.getByTestId('tower-report-summary')).toHaveText(
		'Floor objective complete: Recover the First Ember.'
	);
	await expect(page.getByRole('list', { name: 'Brought back' })).not.toContainText('-');
	await expect(page.getByTestId('tower-report-next')).toContainText('Next objective:');
	await expect(page.getByRole('button', { name: 'See all floors' })).toBeVisible();
	await page.getByRole('link', { name: 'Return to Village' }).click();
	await expect(page).toHaveURL('/village');
	await expect(page.getByTestId('city-scene-resident')).toHaveCount(3);

	// A later visit to the Tower opens on the floors, with the last expedition summarized.
	await page
		.getByRole('navigation', { name: 'City destinations' })
		.getByRole('link', { name: 'Tower' })
		.click();
	await expect(page.getByRole('heading', { name: 'Choose a floor' })).toBeVisible();
	await expect(page.getByTestId('tower-last-expedition')).toContainText(
		'Floor objective complete: Recover the First Ember.'
	);
	await expect(
		page.locator('[data-floor="1"]').getByRole('button', { name: 'Explore again' })
	).toBeVisible();
});
