<script lang="ts">
	import { tick } from 'svelte';
	import EquipmentWorkshop from '$lib/components/EquipmentWorkshop.svelte';
	import SummoningHouse from '$lib/components/summoning/SummoningHouse.svelte';
	import VillageInventoryPanel from '$lib/components/village-shell/VillageInventoryPanel.svelte';
	import VillageMissionsPanel from '$lib/components/village-shell/VillageMissionsPanel.svelte';
	import VillageResidentsPanel from '$lib/components/village-shell/VillageResidentsPanel.svelte';
	import TowerScreen from '$lib/components/tower/TowerScreen.svelte';
	import type {
		CityFirstEmberFacility,
		CityIntent,
		CitySummonIntent,
		CityViewModel
	} from '$lib/city';

	import CityFirstEmberChoice from './CityFirstEmberChoice.svelte';
	import CityModeDock from './CityModeDock.svelte';
	import CityOccupancyLedger from './CityOccupancyLedger.svelte';
	import CityVillageViewport from './CityVillageViewport.svelte';
	import CityNextStep from './CityNextStep.svelte';
	import { nextStepFor } from '$lib/next-step';

	let {
		view,
		onIntent = async () => undefined,
		onSummon = async () => undefined,
		onAskFirstQuestion = async () => undefined,
		onCompleteIntroduction = async () => undefined,
		onBindFirstEmber,
		pendingIntent = null,
		intentError = null,
		onEquipmentChanged,
		onTowerChanged
	}: {
		view: CityViewModel;
		onIntent?: (intent: CityIntent) => void | Promise<void>;
		onSummon?: (intent: CitySummonIntent) => Promise<void>;
		onAskFirstQuestion?: (heroId: string, exactText: string) => Promise<void>;
		onCompleteIntroduction?: () => Promise<void>;
		onBindFirstEmber?: (buildingId: CityFirstEmberFacility) => Promise<void>;
		pendingIntent?: CityIntent | null;
		intentError?: string | null;
		onEquipmentChanged?: () => void | Promise<void>;
		onTowerChanged?: () => void | Promise<void>;
	} = $props();

	let summoningHouseOpen = $state(false);
	const nextStep = $derived(nextStepFor(view));
	let summoningReturnFocus: HTMLElement | null = null;

	function openSummoningHouse() {
		summoningReturnFocus =
			document.activeElement instanceof HTMLElement ? document.activeElement : null;
		summoningHouseOpen = true;
	}

	async function closeSummoningHouse() {
		summoningHouseOpen = false;
		await tick();
		summoningReturnFocus?.focus();
	}
</script>

<section class="city-screen" data-testid="city-screen">
	<CityModeDock
		current={view.mode}
		locked={view.introduction.stage !== 'complete'}
		onOpenSummoningHouse={view.mode === 'village' ? openSummoningHouse : undefined}
	/>
	{#if view.mode === 'village'}
		<div class="village-stage">
			<CityVillageViewport
				{view}
				{onIntent}
				{pendingIntent}
				{intentError}
				onOpenSummoningHouse={openSummoningHouse}
			/>
			<CityOccupancyLedger rows={view.occupancy} />
			{#if summoningHouseOpen}
				<SummoningHouse
					introduction={view.introduction}
					{onSummon}
					{onAskFirstQuestion}
					{onCompleteIntroduction}
					onClose={closeSummoningHouse}
				/>
			{/if}
		</div>
		{#if view.firstEmber && onBindFirstEmber}
			<CityFirstEmberChoice firstEmber={view.firstEmber} onBind={onBindFirstEmber} />
		{/if}
		{#if nextStep && !summoningHouseOpen}
			<CityNextStep step={nextStep} onOpenSummoningHouse={openSummoningHouse} />
		{/if}
	{:else if view.mode === 'residents'}
		<VillageResidentsPanel residents={view.residents} />
	{:else if view.mode === 'tower'}
		<TowerScreen {view} onChanged={onTowerChanged} />
	{:else if view.mode === 'missions' && view.objectives}
		<VillageMissionsPanel objectives={view.objectives} />
	{:else if view.mode === 'inventory' && view.inventory}
		<EquipmentWorkshop
			runId={view.runId}
			initialProjection={view.inventory}
			onChanged={onEquipmentChanged}
		/>
	{:else if view.mode === 'inventory'}
		<VillageInventoryPanel />
	{:else}
		<section class="mode-placeholder" aria-label={`${view.mode} City mode`}>
			<h2>{view.mode}</h2>
			<p>This City record is not available for the current campaign.</p>
		</section>
	{/if}
</section>

<style>
	.city-screen {
		min-height: 100vh;
		background: #080b0f;
		color: #f4ecdf;
	}

	.village-stage {
		position: relative;
		padding: 0.45rem;
	}

	.mode-placeholder {
		min-height: 60vh;
		padding: 2rem;
		text-align: center;
		text-transform: capitalize;
	}

	@media (max-width: 650px) {
		.city-screen {
			padding-bottom: calc(5.65rem + env(safe-area-inset-bottom));
		}

		.village-stage {
			padding: 0.3rem;
		}
	}
</style>
