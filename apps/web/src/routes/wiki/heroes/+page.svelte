<script lang="ts">
	import { assetUrl } from '$lib/asset-url';
	import { base, resolve } from '$app/paths';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import {
		HERO_COLUMNS,
		HERO_DEFAULT_COLLECTION,
		HERO_DEFAULT_COLUMNS,
		HERO_PAGE_SIZES,
		searchHeroArchive
	} from '$lib/hero-archive';
	import ArtworkDialog from '$lib/components/wiki/ArtworkDialog.svelte';
	import ArtworkThumbnail from '$lib/components/wiki/ArtworkThumbnail.svelte';
	let { data } = $props();
	let mounted = $state(false);
	const results = $derived(
		mounted ? searchHeroArchive(data.index, page.url.searchParams) : data.initial
	);
	const gallery = $derived(
		results.heroes.map((hero) => {
			const path = hero.originalPath ?? hero.thumbnail;
			return {
				src: assetUrl(path, `${base}${path}`),
				sourcePath: hero.sourcePath,
				alt: `${hero.displayName} portrait`
			};
		})
	);
	let viewer: ReturnType<typeof ArtworkDialog>;

	onMount(() => {
		mounted = true;
	});

	function collectionHref(collection: 'approved' | 'selected') {
		const params = new SvelteURLSearchParams();
		if (collection !== HERO_DEFAULT_COLLECTION) params.set('collection', collection);
		if (results.pageSize !== 200) params.set('pageSize', String(results.pageSize));
		if (results.columns !== HERO_DEFAULT_COLUMNS) params.set('columns', results.columns);
		return resolve(params.size ? `/wiki/heroes?${params}` : '/wiki/heroes');
	}

	function changeDisplay(setting: 'pageSize' | 'columns', value: string) {
		const params = new SvelteURLSearchParams(page.url.searchParams);
		params.set(setting, value);
		if (setting === 'pageSize') params.delete('page');
		void goto(resolve(`/wiki/heroes?${params}`), { keepFocus: true, noScroll: true });
	}

	function submitSearch(event: SubmitEvent) {
		event.preventDefault();
		const form = event.currentTarget as HTMLFormElement;
		const params = new SvelteURLSearchParams();
		for (const [key, value] of new FormData(form)) params.set(key, String(value));
		void goto(resolve(`/wiki/heroes?${params}`), { keepFocus: true, noScroll: true });
	}
</script>

<svelte:head>
	<title>Hero archive · Summonlab Wiki</title>
	<meta
		name="description"
		content="Browse 736 named Summonlab heroes: the approved roster, historical candidates, earlier studies, and combat prototypes."
	/>
</svelte:head>

<main>
	<header>
		<h1>The hero archive</h1>
		<nav class="collections" aria-label="Hero galleries">
			<a
				href={collectionHref('selected')}
				aria-current={results.collection === 'selected' ? 'page' : undefined}>Selected heroes</a
			>
			<a
				href={collectionHref('approved')}
				aria-current={results.collection === 'approved' ? 'page' : undefined}>Approved roster</a
			>
		</nav>
	</header>

	<form
		onsubmit={submitSearch}
		method="GET"
		action={resolve('/wiki/heroes')}
		role="search"
		aria-label="Find a hero"
	>
		<label class="search-field"
			><span>Name, hair, or wardrobe</span><input
				type="search"
				name="q"
				value={results.query}
				placeholder="Try Eirar, locs, or patchwork…"
				maxlength="160"
			/></label
		>
		<label
			><span id="hero-collection-label">Collection</span><select
				name="collection"
				aria-labelledby="hero-collection-label"
				value={results.collection}
				>{#each results.collections as collection (collection.id)}<option value={collection.id}
						>{collection.label} ({collection.count})</option
					>{/each}</select
			></label
		>
		{#if results.pageSize !== 200}<input
				type="hidden"
				name="pageSize"
				value={results.pageSize}
			/>{/if}
		{#if results.columns !== HERO_DEFAULT_COLUMNS}<input
				type="hidden"
				name="columns"
				value={results.columns}
			/>{/if}
		<button type="submit">Find heroes</button>
	</form>

	<section class="hero-results" aria-labelledby="hero-results-title">
		<h2 id="hero-results-title">
			{results.collection === 'selected' ? 'Selected heroes' : 'Hero portraits'}
		</h2>
		{#if results.collection === 'selected'}
			<p class="selection-note">
				Visual favorites chosen for distinctive silhouettes, color palettes, and character.
			</p>
		{/if}
		<div class="gallery-toolbar">
			<div class="results-heading" aria-live="polite">
				<p>
					<strong>{results.total}</strong>
					{results.total === 1 ? 'hero' : 'heroes'}{results.query
						? ` matching “${results.query}”`
						: ''}
				</p>
				{#if results.pageCount > 1}
					<span>{results.first}–{results.last} · Page {results.page} of {results.pageCount}</span>
				{/if}
			</div>
			<div class="display-controls" role="group" aria-label="Gallery display">
				<label>
					<span>Heroes per page</span>
					<select
						value={String(results.pageSize)}
						onchange={(event) => changeDisplay('pageSize', event.currentTarget.value)}
					>
						{#each HERO_PAGE_SIZES as size (size)}<option value={String(size)}>{size}</option
							>{/each}
					</select>
				</label>
				<label>
					<span>Columns</span>
					<select
						value={results.columns}
						onchange={(event) => changeDisplay('columns', event.currentTarget.value)}
					>
						{#each HERO_COLUMNS as columns (columns)}<option value={columns}
								>{columns === 'auto' ? 'Auto' : columns}</option
							>{/each}
					</select>
				</label>
			</div>
		</div>

		{#snippet pagination()}
			{#if results.pageCount > 1}
				<nav class="pagination" aria-label="Hero archive pages">
					{#if results.previousHref}<a href={results.previousHref} rel="prev">← Previous</a
						>{:else}<span>← Previous</span>{/if}
					<span>Page {results.page} / {results.pageCount}</span>
					{#if results.nextHref}<a href={results.nextHref} rel="next">Next →</a>{:else}<span
							>Next →</span
						>{/if}
				</nav>
			{/if}
		{/snippet}
		{@render pagination()}
		<div
			class="portraits"
			style:--hero-columns={results.columns === 'auto'
				? null
				: `repeat(${results.columns}, minmax(0, 1fr))`}
		>
			{#each results.heroes as hero, index (hero.heroId)}
				<article>
					<div class="portrait">
						<ArtworkThumbnail
							src={gallery[index].src}
							alt={gallery[index].alt}
							width={hero.width}
							height={hero.height}
							aspectRatio="2 / 3"
							onclick={(event) => viewer.openAt(index, event.currentTarget)}
						/>
					</div>
					<div class="caption">
						{#if results.collection === 'all' || hero.collection !== 'approved'}
							<p class:approved={hero.collection === 'approved'} class="status">{hero.status}</p>
						{/if}
						<h3>{hero.displayName}</h3>
					</div>
				</article>
			{/each}
		</div>
		{#if results.total === 0}<div class="empty">
				<h3>No heroes match this search.</h3>
				<p>Try a shorter name or another collection.</p>
				<a href={resolve('/wiki/heroes?collection=all')}>Show all collections →</a>
			</div>{/if}
		{@render pagination()}
	</section>
	<ArtworkDialog bind:this={viewer} images={gallery} />

	<footer>
		<a
			href="https://github.com/jmoraispk/summonlab/blob/codex/public-archive-readme/docs/readme-gallery/hero-archive.md"
			>Browse the GitHub galleries and collection notes ↗</a
		><a href={resolve('/wiki/art/living-village-heroes')}>Living Village visual packet →</a>
	</footer>
</main>

<style>
	main {
		max-width: 104rem;
		margin: auto;
		padding: clamp(2rem, 5vw, 5rem);
	}
	header {
		max-width: 55rem;
		margin-bottom: 2rem;
	}
	h1 {
		margin: 0.8rem 0 1.2rem;
		font:
			clamp(2.8rem, 5vw, 5rem)/1 Georgia,
			serif;
		letter-spacing: -0.045em;
	}
	.collections {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	.collections a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		padding: 0.5rem 0.9rem;
		border: 1px solid var(--line);
		font:
			0.8rem/1.4 ui-monospace,
			monospace;
	}
	.collections a:hover,
	.collections a[aria-current='page'] {
		border-color: #bb7746;
		background: #21180f;
		color: var(--paper);
		text-decoration: none;
	}
	form {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 0.8rem;
		padding: 1.1rem;
		border: 1px solid var(--line);
		background: #100e09;
	}
	label {
		display: grid;
		gap: 0.5rem;
		min-width: 0;
		flex: 1 1 15rem;
	}
	.search-field {
		flex: 2 1 20rem;
	}
	label > span {
		color: #baa88d;
		font:
			0.67rem ui-monospace,
			monospace;
		text-transform: uppercase;
		letter-spacing: 0.08em;
	}
	input,
	select,
	button {
		min-width: 0;
		min-height: 2.8rem;
		padding: 0.7rem;
		border: 1px solid #564632;
		border-radius: 0.15rem;
		background: #17130d;
		color: var(--paper);
		font:
			0.9rem Georgia,
			serif;
	}
	button {
		padding-inline: 1.3rem;
		background: #c58b57;
		color: #160f08;
		font-weight: bold;
		cursor: pointer;
	}
	.hero-results {
		margin-top: 2rem;
	}
	.hero-results h2 {
		margin: 0;
		font:
			400 2rem/1.15 Georgia,
			serif;
	}
	.selection-note {
		margin: 0.6rem 0 0;
		color: var(--muted);
		font:
			1rem/1.5 Georgia,
			serif;
	}
	.gallery-toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		justify-content: space-between;
		gap: 0.85rem;
		margin: 1rem 0;
	}
	.display-controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.65rem;
	}
	.display-controls label {
		flex: 1 1 auto;
	}
	.results-heading {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.5rem;
	}
	.results-heading p {
		margin: 0;
		color: #d9cbb7;
		font:
			1.1rem Georgia,
			serif;
		overflow-wrap: anywhere;
	}
	.results-heading > span {
		color: #aaa08e;
		font:
			0.72rem ui-monospace,
			monospace;
	}
	.pagination {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.6rem;
		margin: 1rem 0;
		padding: 0.8rem 0;
		border-block: 1px solid var(--line);
		font:
			0.75rem ui-monospace,
			monospace;
	}
	a {
		color: #d9ab79;
		text-decoration: none;
	}
	a:hover {
		color: #f3ead9;
		text-decoration: underline;
	}
	.pagination > span {
		color: #817564;
	}
	.portraits {
		display: grid;
		grid-template-columns: var(--hero-columns, repeat(auto-fill, minmax(min(100%, 12rem), 1fr)));
		gap: 1.2rem;
	}
	article {
		min-width: 0;
		border: 1px solid var(--line);
		background: #110f0a;
	}
	.portrait {
		--artwork-thumbnail-background: #15120c;
		--artwork-thumbnail-focus: #d9ab79;
		aspect-ratio: 2 / 3;
	}
	.caption {
		container-type: inline-size;
		padding: clamp(0.4rem, 1vw, 0.85rem);
	}
	.status {
		margin: 0;
		color: #a99b87;
		font:
			0.64rem/1.5 ui-monospace,
			monospace;
	}
	.status.approved {
		color: #c6b983;
	}
	h3 {
		margin: 0;
		font:
			clamp(0.8rem, 9cqi, 1.35rem)/1.2 Georgia,
			serif;
		overflow-wrap: anywhere;
	}
	.empty {
		padding: 3rem 0;
		color: #aaa08e;
	}
	footer {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 2rem;
		margin-top: 2rem;
		font:
			0.8rem/1.6 Georgia,
			serif;
	}
	a:focus-visible,
	input:focus-visible,
	select:focus-visible,
	button:focus-visible {
		outline: 2px solid #d9ab79;
		outline-offset: 3px;
	}
	@media (max-width: 550px) {
		main {
			padding: 2rem 1rem;
		}
		.portraits {
			grid-template-columns: var(--hero-columns, repeat(2, minmax(0, 1fr)));
			gap: 0.65rem;
		}
		form button {
			width: 100%;
		}
		.pagination {
			font-size: 0.68rem;
		}
	}
</style>
