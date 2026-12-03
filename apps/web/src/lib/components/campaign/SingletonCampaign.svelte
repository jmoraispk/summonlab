<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import type { AuthoritativeEvent } from '@summonlab/contracts';
	import { onDestroy } from 'svelte';

	import PlayerMenu from '$lib/components/PlayerMenu.svelte';
	import RunConnection from '$lib/components/RunConnection.svelte';
	import CityScreen from '$lib/components/city/CityScreen.svelte';
	import type { CityFirstEmberFacility, CityIntent, CitySummonIntent } from '$lib/city';
	import type { CampaignPageData } from '$lib/server/singleton-village-page';

	let { data }: { data: CampaignPageData } = $props();
	let eventCue = $state<AuthoritativeEvent | null>(null);
	let pendingCityIntent = $state<CityIntent | null>(null);
	let cityIntentError = $state<string | null>(null);
	let eventCueTimer: ReturnType<typeof setTimeout> | null = null;
	const pageTitle = $derived(
		data.city
			? `${data.city.mode[0].toUpperCase()}${data.city.mode.slice(1)} · Hearth 01 · summonlab`
			: 'Hearth 01 · summonlab'
	);

	onDestroy(() => {
		if (eventCueTimer) clearTimeout(eventCueTimer);
	});

	async function refreshProjection() {
		await invalidateAll();
	}

	async function responseMessage(response: Response, fallback: string): Promise<void> {
		const body = (await response.json().catch(() => ({}))) as { message?: string };
		if (!response.ok) throw new Error(body.message ?? fallback);
	}

	async function summonHero(intent: CitySummonIntent): Promise<void> {
		const response = await fetch(`/api/campaigns/${data.snapshot.runId}/summons`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(intent)
		});
		await responseMessage(response, 'The summoning threshold did not open.');
		await invalidateAll();
	}

	async function askFirstQuestion(heroId: string, exactText: string): Promise<void> {
		const response = await fetch(`/api/runs/${data.snapshot.runId}/conversations`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				targetHeroId: heroId,
				kind: 'ask',
				exactText,
				tone: 'reassuring',
				delivery: 'private',
				orderIntent: null
			})
		});
		await responseMessage(response, 'The hero did not answer.');
		await invalidateAll();
	}

	async function completeIntroduction(): Promise<void> {
		const response = await fetch(`/api/campaigns/${data.snapshot.runId}/onboarding`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ step: 3 })
		});
		await responseMessage(response, 'The introductions stayed open.');
		await invalidateAll();
	}

	async function bindFirstEmber(buildingId: CityFirstEmberFacility): Promise<void> {
		const rationale = {
			kitchen: 'feed-everyone',
			dormitory: 'protect-recovery',
			'training-ground': 'prepare-tower'
		}[buildingId];
		const response = await fetch(`/api/runs/${data.snapshot.runId}/first-ember`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ action: 'commit', buildingId, rationale })
		});
		await responseMessage(response, 'The First Ember did not take hold. Try again.');
		await invalidateAll();
	}

	function postCityIntent(intent: CityIntent): Promise<Response> {
		return fetch(`/api/runs/${data.snapshot.runId}/city-actions`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(intent)
		});
	}

	async function conflictCode(response: Response): Promise<string | null> {
		if (response.status !== 409) return null;
		const body = (await response
			.clone()
			.json()
			.catch(() => ({}))) as { code?: string };
		return body.code ?? null;
	}

	function residentName(heroId: string): string {
		return data.city?.residents.find((resident) => resident.heroId === heroId)?.name ?? 'That hero';
	}

	async function submitCityIntent(intent: CityIntent) {
		if (pendingCityIntent) return;
		pendingCityIntent = intent;
		cityIntentError = null;
		try {
			let response = await postCityIntent(intent);
			if ((await conflictCode(response)) === 'STALE_RUN_VERSION') {
				// The settlement advanced between render and click (a clock tick or a resident's own
				// plan). Refresh once and resend if the order still applies to the hero.
				await invalidateAll();
				const resident = data.city?.residents.find(({ heroId }) => heroId === intent.heroId);
				if (data.city && resident?.availableActions.includes(intent.action)) {
					response = await postCityIntent({
						...intent,
						expectedVersion: data.city.expectedVersion
					});
				}
			}
			const conflict = await conflictCode(response);
			if (conflict === 'STALE_RUN_VERSION' || conflict === 'ILLEGAL_ACTION') {
				await invalidateAll();
				throw new Error(
					`${residentName(intent.heroId)} can't take that order right now. The Village view is up to date; choose again.`
				);
			}
			await responseMessage(response, 'The resident action was not recorded.');
			await invalidateAll();
		} catch (error) {
			cityIntentError =
				error instanceof Error ? error.message : 'The resident action was not recorded.';
		} finally {
			pendingCityIntent = null;
		}
	}

	function showEventCue(event: AuthoritativeEvent) {
		eventCue = event;
		if (eventCueTimer) clearTimeout(eventCueTimer);
		eventCueTimer = setTimeout(() => (eventCue = null), 4_600);
	}
</script>

<svelte:head>
	<title>{pageTitle}</title>
	<meta name="description" content="Enter Hearth 01 and guide its first summoned company." />
</svelte:head>

<main>
	<RunConnection
		runId={data.snapshot.runId}
		initialCursor={data.eventHead.eventCursor}
		onRefresh={refreshProjection}
		onEvent={showEventCue}
	/>
	{#if data.city}
		<CityScreen
			view={{ ...data.city, eventCue }}
			onIntent={submitCityIntent}
			onSummon={summonHero}
			onAskFirstQuestion={askFirstQuestion}
			onCompleteIntroduction={completeIntroduction}
			onBindFirstEmber={bindFirstEmber}
			pendingIntent={pendingCityIntent}
			intentError={cityIntentError}
			onEquipmentChanged={refreshProjection}
			onTowerChanged={refreshProjection}
		/>
	{:else}
		<section class="unavailable" role="status">
			<h1>Hearth 01 is reconnecting.</h1>
			<p>The authoritative Village projection is temporarily unavailable.</p>
		</section>
	{/if}
</main>

{#if data.campaignView}
	<PlayerMenu
		runId={data.snapshot.runId}
		initialObjectives={data.campaignView.objectives}
		villageNavigation
		compact={data.city?.mode !== 'village'}
	/>
{/if}

<style>
	:global(body) {
		overflow-x: hidden;
		background: #080a0e;
	}

	main {
		min-height: 100vh;
		background: #080a0e;
	}

	.unavailable {
		display: grid;
		min-height: 70vh;
		place-content: center;
		padding: 2rem;
		color: #eee5d8;
		text-align: center;
	}

	.unavailable h1 {
		font-family: Georgia, serif;
		font-weight: 400;
	}

	.unavailable p {
		color: #eee5d888;
	}
</style>
