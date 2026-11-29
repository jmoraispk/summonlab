<script lang="ts">
	import { repositoryArtLink } from '$lib/asset-url';
	import { tick } from 'svelte';
	import type { EquipmentWikiRecord } from '$lib/server/equipment-wiki-catalog';

	import {
		EQUIPMENT_PAGE_SIZE,
		EQUIPMENT_RANKS,
		equipmentCatalogPage,
		equipmentCatalogView,
		type EquipmentCatalogFilters
	} from './equipment-visual-catalog-model';

	let {
		records,
		section
	}: { records: readonly EquipmentWikiRecord[]; section: 'armor' | 'weapons' } = $props();
	type Filters = Omit<EquipmentCatalogFilters, 'view'>;
	const emptyFilters: Filters = { q: '', rank: '', equipmentClass: '' };
	let filters = $state<Filters>({ ...emptyFilters });
	let armorView = $state<'sets' | 'items'>('sets');
	let requestedPage = $state(1);
	let searchInput: HTMLInputElement;
	let resultCount: HTMLParagraphElement | undefined;
	const view = $derived(section === 'armor' ? armorView : 'weapons');
	const result = $derived(equipmentCatalogPage(records, { ...filters, view }, requestedPage));
	const classes = $derived([
		...new Map(
			records
				.filter((record) => equipmentCatalogView(record) === view)
				.map((record) => [record.equipmentClass, record.className])
		).entries()
	]);
	const groups = $derived(
		EQUIPMENT_RANKS.map((rank) => ({
			rank,
			records: result.records.filter((record) => record.rank === rank)
		})).filter((group) => group.records.length)
	);
	const rankNames: Record<string, string> = {
		F: 'Common',
		E: 'Uncommon',
		D: 'Rare',
		C: 'Epic',
		B: 'Mythic',
		A: 'Fabled',
		S: 'Legendary'
	};
	const hasFilters = $derived(Boolean(filters.q || filters.rank || filters.equipmentClass));
	const resultLabel = $derived(
		view === 'sets' ? 'complete set' : view === 'items' ? 'individual item' : 'weapon'
	);

	function update(next: Partial<Filters>): void {
		filters = { ...filters, ...next };
		requestedPage = 1;
	}

	function changeView(nextView: typeof armorView): void {
		if (armorView === nextView) return;
		armorView = nextView;
		update({ q: '', equipmentClass: '' });
	}

	function clearSearch(): void {
		update({ q: '' });
		searchInput.focus();
	}

	async function revealResults(): Promise<void> {
		await tick();
		resultCount?.focus({ preventScroll: true });
		resultCount?.scrollIntoView({ block: 'start' });
	}

	async function showPiece(assetKey: string): Promise<void> {
		const piece = records.find((record) => record.assetKey === assetKey);
		if (!piece) return;
		armorView = 'items';
		update({ ...emptyFilters, q: piece.name });
		await revealResults();
	}

	async function showPage(page: number): Promise<void> {
		requestedPage = page;
		await revealResults();
	}
</script>

<section
	id={section}
	class="equipment-catalog"
	class:weapons={section === 'weapons'}
	aria-labelledby={`${section}-heading`}
>
	<header class="catalog-heading">
		<h2 id={`${section}-heading`}>{section === 'armor' ? 'Armor' : 'Weapons'}</h2>
		{#if section === 'armor'}
			<div class="view-controls" role="group" aria-label="Armor view">
				<button type="button" aria-pressed={view === 'sets'} onclick={() => changeView('sets')}
					>Complete sets</button
				>
				<button type="button" aria-pressed={view === 'items'} onclick={() => changeView('items')}
					>Individual items</button
				>
			</div>
		{:else}
			<p class="section-note">Includes staffs used as casting focuses.</p>
		{/if}
	</header>
	<form class="catalog-controls" onsubmit={(event) => event.preventDefault()}>
		<div class="search-control">
			<label for={`${section}-search`}>Search {section}</label>
			<div class="search-field">
				<input
					id={`${section}-search`}
					bind:this={searchInput}
					type="search"
					placeholder="Material or item name…"
					value={filters.q}
					oninput={(event) => update({ q: event.currentTarget.value })}
				/>
				{#if filters.q}
					<button type="button" class="clear-search" aria-label="Clear search" onclick={clearSearch}
						>×</button
					>
				{/if}
			</div>
		</div>
		<label>
			<span>Rank</span>
			<select
				aria-label="Rank"
				value={filters.rank}
				onchange={(event) => update({ rank: event.currentTarget.value })}
			>
				<option value="">All ranks</option>
				{#each EQUIPMENT_RANKS as rank (rank)}<option value={rank}
						>{rank} · {rankNames[rank]}</option
					>{/each}
			</select>
		</label>
		<label>
			<span>Equipment class</span>
			<select
				aria-label="Equipment class"
				value={filters.equipmentClass}
				onchange={(event) => update({ equipmentClass: event.currentTarget.value })}
			>
				<option value="">All classes</option>
				{#each classes as [id, name] (id)}<option value={id}>{name}</option>{/each}
			</select>
		</label>
		{#if hasFilters}
			<button class="clear-filters" type="button" onclick={() => update(emptyFilters)}
				>Clear filters</button
			>
		{/if}
	</form>
	<p
		class="result-count"
		role="status"
		aria-live="polite"
		aria-atomic="true"
		tabindex="-1"
		bind:this={resultCount}
	>
		{result.total}
		{resultLabel}{result.total === 1 ? '' : 's'}
		{#if result.pageCount > 1}
			· Showing {(result.page - 1) * EQUIPMENT_PAGE_SIZE + 1}–{Math.min(
				result.page * EQUIPMENT_PAGE_SIZE,
				result.total
			)}
		{/if}
	</p>

	{#if result.total === 0}
		<p class="empty-state">
			No equipment matches these filters. Try another material, rank, or class.
		</p>
	{/if}

	{#each groups as group (group.rank)}
		<section class="rank-group" aria-labelledby={`${section}-rank-${group.rank}`}>
			<header class="rank-heading">
				<h3 id={`${section}-rank-${group.rank}`}>Rank {group.rank}</h3>
				<span>{rankNames[group.rank]}</span>
			</header>
			<div class="equipment-grid" class:set-grid={view === 'sets'}>
				{#each group.records as record (record.assetKey)}
					<article class="equipment-card">
						<div class="image-well" class:portrait={record.role === 'armor-set-reference'}>
							<img
								src={record.image.publicPath}
								alt={`${record.name}, approved equipment artwork`}
								width={record.image.width}
								height={record.image.height}
								loading="lazy"
								decoding="async"
							/>
						</div>
						<div class="card-copy">
							<p class="class-label">{record.className} · Rank {record.rank}</p>
							<h4>{record.name}</h4>
							{#if record.integration === 'pending'}
								<p class="pending-status">Approved artwork · gameplay integration pending</p>
							{/if}
							{#if record.pieces.length}
								<div
									class="piece-links"
									role="group"
									aria-label={`${record.material} ${record.className} individual pieces`}
								>
									{#each record.pieces as piece (piece.assetKey)}
										<button type="button" onclick={() => showPiece(piece.assetKey)}
											>{piece.slot[0].toUpperCase() + piece.slot.slice(1)}</button
										>
									{/each}
								</div>
							{/if}
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- external original file -->
							<a class="source-link" href={repositoryArtLink(record.sourcePath)}
								>Original approved PNG ↗</a
							>
						</div>
					</article>
				{/each}
			</div>
		</section>
	{/each}
	{#if result.pageCount > 1}
		<nav
			class="pagination"
			aria-label={section === 'armor' ? 'Armor image pages' : 'Weapon image pages'}
		>
			<button type="button" disabled={result.page === 1} onclick={() => showPage(result.page - 1)}
				>Previous page</button
			>
			<span>Page {result.page} of {result.pageCount}</span>
			<button
				type="button"
				disabled={result.page === result.pageCount}
				onclick={() => showPage(result.page + 1)}>Next page</button
			>
		</nav>
	{/if}
</section>

<style>
	.equipment-catalog {
		--accent: #e5aa73;
		margin-top: 1.75rem;
		scroll-margin-top: 5.5rem;
		container-type: inline-size;
		color: var(--paper);
	}
	.equipment-catalog.weapons {
		margin-top: 4rem;
		padding-top: 1.5rem;
		border-top: 1px solid var(--line);
	}
	.catalog-heading {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.5rem;
		margin-bottom: 1rem;
	}
	.class-label,
	label > span,
	.search-control > label,
	.result-count,
	.rank-heading span,
	.source-link {
		font-family: ui-monospace, monospace;
		font-size: 0.67rem;
		letter-spacing: 0.09em;
		text-transform: uppercase;
	}
	h2 {
		margin: 0;
		font:
			400 clamp(2.2rem, 4vw, 3.6rem)/1 Georgia,
			serif;
		letter-spacing: -0.045em;
	}
	.section-note {
		margin: 0;
		color: var(--muted);
		font:
			0.98rem/1.5 Georgia,
			serif;
	}
	.view-controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	button {
		min-height: 2.75rem;
		padding: 0.65rem 0.9rem;
		border: 1px solid var(--line);
		border-radius: 0.2rem;
		background: #090805;
		color: var(--accent);
		font:
			0.74rem/1.4 ui-monospace,
			monospace;
		cursor: pointer;
	}
	button:hover,
	button[aria-pressed='true'] {
		border-color: #bb7746;
		background: #21180f;
		color: #f3ead9;
	}
	button:disabled {
		opacity: 0.4;
		cursor: default;
	}
	.catalog-controls {
		display: grid;
		grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr) minmax(0, 1fr);
		gap: 1px;
		border: 1px solid var(--line);
		background: var(--line);
	}
	.catalog-controls > label,
	.search-control {
		min-width: 0;
		padding: 0.75rem;
		background: #0c0b08;
	}
	label > span,
	.search-control > label {
		display: block;
		margin-bottom: 0.5rem;
		color: var(--muted);
		font-size: 0.61rem;
	}
	input,
	select {
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		min-height: 2.75rem;
		padding: 0.6rem;
		border: 1px solid var(--line);
		border-radius: 0.2rem;
		background: #090805;
		color: #f3ead9;
		font:
			0.8rem ui-monospace,
			monospace;
	}
	.search-field {
		position: relative;
	}
	.search-field input {
		padding-right: 3rem;
	}
	.search-field input::-webkit-search-cancel-button {
		display: none;
	}
	.clear-search {
		position: absolute;
		inset: 1px 1px 1px auto;
		min-width: 2.75rem;
		min-height: 0;
		padding: 0;
		border: 0;
		font-size: 1.1rem;
	}
	.clear-filters {
		grid-column: 1 / -1;
		border: 0;
	}
	.result-count {
		scroll-margin-top: 6rem;
		margin: 1.3rem 0 0.5rem;
		color: var(--accent);
	}
	.rank-group {
		margin: 1.5rem 0 2rem;
	}
	.rank-heading {
		display: flex;
		gap: 1rem;
		align-items: baseline;
		margin-bottom: 0.85rem;
	}
	h3 {
		margin: 0;
		font:
			400 2rem Georgia,
			serif;
		letter-spacing: -0.035em;
	}
	.rank-heading span {
		color: var(--muted);
	}
	.equipment-grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 1px;
		border: 1px solid var(--line);
		background: var(--line);
	}
	.set-grid {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
	.equipment-card {
		display: flex;
		flex-direction: column;
		min-width: 0;
		background: #0c0b08;
	}
	.image-well {
		aspect-ratio: 1;
		background: #090805;
	}
	.image-well.portrait {
		aspect-ratio: 2 / 3;
	}
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
	.card-copy {
		display: flex;
		flex: 1;
		flex-direction: column;
		padding: 1rem;
		border-top: 1px solid var(--line);
	}
	.class-label {
		margin: 0;
		color: var(--ember);
		font-size: 0.6rem;
	}
	h4 {
		margin: 0.5rem 0 0.8rem;
		font:
			400 1.4rem/1.15 Georgia,
			serif;
		overflow-wrap: anywhere;
	}
	.piece-links {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		margin-bottom: 1rem;
	}
	.piece-links button {
		min-height: 2.5rem;
		padding: 0.4rem 0.6rem;
		font-size: 0.63rem;
	}
	.pending-status {
		margin: 0 0 1rem;
		color: var(--accent);
		font:
			0.72rem/1.5 ui-monospace,
			monospace;
	}
	.source-link {
		align-self: start;
		margin-top: auto;
		color: var(--muted);
		font-size: 0.57rem;
		text-underline-offset: 0.25em;
	}
	.pagination {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		margin: 1.5rem 0;
	}
	.pagination span {
		color: var(--muted);
		font:
			0.72rem/1.5 ui-monospace,
			monospace;
		text-align: center;
	}
	.empty-state {
		padding: 2rem 1rem;
		border: 1px solid var(--line);
		color: var(--muted);
		text-align: center;
	}
	button:focus-visible,
	input:focus-visible,
	select:focus-visible,
	a:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 3px;
	}
	@container (max-width: 52rem) {
		.equipment-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.set-grid {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.card-copy {
			padding: 0.75rem;
		}
	}
	@container (max-width: 36rem) {
		.catalog-controls {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.search-control {
			grid-column: 1 / -1;
		}
		.set-grid {
			grid-template-columns: minmax(0, 1fr);
		}
		.pagination {
			gap: 0.35rem;
		}
		.pagination button {
			padding: 0.6rem;
			font-size: 0.65rem;
		}
	}
</style>
