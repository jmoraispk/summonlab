<script lang="ts">
	import { resolve } from '$app/paths';

	let { data } = $props();
	const databases = [
		{
			id: 'heroes',
			name: 'Hero Database',
			description: 'Selected portraits and the full approved roster.',
			path: '/wiki/heroes'
		},
		{
			id: 'monsters',
			name: 'Monster Database',
			description: 'Monster families, forms, and affinity variants.',
			path: '/wiki/creatures/monsters'
		},
		{
			id: 'equipment',
			name: 'Equipment Database',
			description: 'Armor sets, individual pieces, and weapons.',
			path: '/wiki/mechanics/equipment'
		},
		{
			id: 'skills',
			name: 'Skills Database',
			description: 'Skill emblems organized by rank or family.',
			path: '/wiki/mechanics/skills/visual-catalog'
		}
	] as const;
</script>

<svelte:head>
	<title>Archive Home · Summonlab Wiki</title>
</svelte:head>

<main>
	<h1>Archive Home</h1>
	<nav class="database-grid" aria-label="Wiki databases">
		{#each databases as database (database.id)}
			{@const artwork = data.artwork[database.id]}
			<a
				class="database-card"
				href={resolve(database.path)}
				aria-labelledby={`database-${database.id}`}
				aria-describedby={`database-${database.id}-description`}
			>
				<div class={`cover ${database.id}`}>
					{#if artwork}
						<img
							src={artwork.src}
							alt={artwork.alt}
							width={artwork.width}
							height={artwork.height}
							decoding="async"
						/>
					{:else}
						<span>Artwork unavailable</span>
					{/if}
				</div>
				<div class="database-copy">
					<h2 id={`database-${database.id}`}>{database.name}</h2>
					<span class="arrow" aria-hidden="true">→</span>
					<p id={`database-${database.id}-description`}>{database.description}</p>
				</div>
			</a>
		{/each}
	</nav>
</main>

<style>
	main {
		max-width: 76rem;
		margin-inline: auto;
		padding: clamp(2rem, 4.3vw, 4.5rem) clamp(1rem, 4.3vw, 4.5rem) 4rem;
		container-type: inline-size;
	}
	h1 {
		margin: 0 0 clamp(1.4rem, 3vw, 2.25rem);
		color: var(--paper);
		font:
			400 clamp(3rem, 5.1vw, 5rem)/1 Georgia,
			serif;
		letter-spacing: -0.05em;
	}
	.database-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1px;
		border: 1px solid var(--line);
		background: var(--line);
	}
	.database-card {
		display: grid;
		grid-template-rows: auto 1fr;
		min-width: 0;
		background: #0c0b08;
		color: var(--paper);
		text-decoration: none;
	}
	.database-card:hover {
		background: #20170f;
	}
	.database-card:focus-visible {
		position: relative;
		z-index: 1;
		outline: 2px solid #e5aa73;
		outline-offset: -2px;
	}
	.cover {
		display: grid;
		place-items: center;
		aspect-ratio: 2 / 1;
		overflow: hidden;
		border-bottom: 1px solid var(--line);
		background: #0a0b0d;
		color: var(--muted);
		font:
			0.75rem ui-monospace,
			monospace;
	}
	.cover img {
		display: block;
		width: 100%;
		height: 100%;
		min-height: 0;
		object-fit: cover;
	}
	.heroes img,
	.monsters img {
		object-position: center 3%;
	}
	.equipment img {
		object-position: center 23%;
	}
	.skills img {
		box-sizing: border-box;
		padding: clamp(0.55rem, 1vw, 0.9rem);
		object-fit: contain;
	}
	.database-copy {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-content: start;
		align-items: baseline;
		gap: 0.5rem 1rem;
		padding: clamp(1rem, 2vw, 1.55rem);
	}
	h2 {
		margin: 0;
		font:
			400 clamp(1.6rem, 3.1cqi, 2.45rem)/1.1 Georgia,
			serif;
		letter-spacing: -0.025em;
	}
	.arrow {
		color: #e5aa73;
		font:
			1.2rem/1 ui-monospace,
			monospace;
	}
	.database-copy p {
		grid-column: 1 / -1;
		margin: 0;
		color: var(--muted);
		font:
			1rem/1.45 Georgia,
			serif;
	}
	@container (width < 33rem) {
		.database-grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
