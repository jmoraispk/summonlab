<script lang="ts">
	import type { EquipmentWikiRecord } from '$lib/server/equipment-wiki-catalog';
	import EquipmentVisualCatalog from './EquipmentVisualCatalog.svelte';
	import type { EquipmentCatalogGrouping } from './equipment-visual-catalog-model';

	let { title, records }: { title: string; records: readonly EquipmentWikiRecord[] } = $props();
	let grouping = $state<EquipmentCatalogGrouping>('rank');
</script>

<header class="equipment-intro">
	<h1 id="equipment">{title}</h1>
	<div class="equipment-actions">
		<div class="grouping-controls" role="group" aria-label="Equipment grouping">
			<button type="button" aria-pressed={grouping === 'rank'} onclick={() => (grouping = 'rank')}>
				Show per rank
			</button>
			<button type="button" aria-pressed={grouping === 'type'} onclick={() => (grouping = 'type')}>
				Show per type
			</button>
		</div>
		<nav aria-label="Equipment sections">
			<a href="#armor">Armor</a>
			<a href="#weapons">Weapons</a>
		</nav>
	</div>
</header>
<EquipmentVisualCatalog {records} section="armor" {grouping} />
<EquipmentVisualCatalog {records} section="weapons" {grouping} />

<style>
	.equipment-intro {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 1.2rem 2rem;
		padding-bottom: 1.25rem;
		border-bottom: 1px solid var(--line);
	}
	h1 {
		margin: 0;
		font:
			400 clamp(2.9rem, 6vw, 5.4rem)/0.95 Georgia,
			serif;
		letter-spacing: -0.05em;
	}
	.equipment-actions,
	.grouping-controls,
	nav {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	.equipment-actions {
		flex: 1 1 auto;
		min-width: 0;
		justify-content: space-between;
		gap: 0.75rem 1rem;
	}
	a,
	button {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		padding: 0.5rem 1rem;
		border: 1px solid var(--line);
		background: #090805;
		color: #e5aa73;
		font:
			0.76rem/1.4 ui-monospace,
			monospace;
		text-decoration: none;
		cursor: pointer;
	}
	button {
		border-radius: 0.2rem;
	}
	a:hover,
	button:hover,
	button[aria-pressed='true'] {
		border-color: #bb7746;
		background: #21180f;
		color: var(--paper);
	}
	a:focus-visible,
	button:focus-visible {
		outline: 2px solid #e5aa73;
		outline-offset: 3px;
	}
</style>
