<script lang="ts">
	import { resolve } from '$app/paths';

	import { reportSummary, rewardLabel } from './tower-report';

	let {
		outcome,
		loot,
		floorObjective = null,
		nextObjective = null,
		onExploreAgain,
		onShowFloors
	}: {
		outcome: 'victory' | 'defeat' | 'extracted';
		loot: readonly { readonly kind: string; readonly key: string; readonly amount: number }[];
		floorObjective?: string | null;
		nextObjective?: string | null;
		onExploreAgain: () => void | Promise<void>;
		onShowFloors?: () => void;
	} = $props();
</script>

<section class="report" aria-labelledby="report-title">
	<p>Expedition report</p>
	<h1 id="report-title">
		{outcome === 'defeat' ? 'The company was driven back.' : 'The company returned to Hearth 01.'}
	</h1>
	<span data-testid="tower-report-summary">{reportSummary(outcome, floorObjective)}</span>
	{#if loot.length > 0}
		<h2>Brought back</h2>
		<ul aria-label="Brought back">
			{#each loot as item, index (`${item.kind}:${item.key}:${index}`)}<li>
					{rewardLabel(item.key)} ×{item.amount}
				</li>{/each}
		</ul>
	{/if}
	{#if nextObjective}
		<strong class="next" data-testid="tower-report-next">Next objective: {nextObjective}</strong>
	{/if}
	<div>
		<a class="primary" href={resolve('/village')}>Return to Village</a><button
			type="button"
			onclick={onExploreAgain}>Explore Floor 01 again</button
		>{#if onShowFloors}<button type="button" onclick={onShowFloors}>See all floors</button>{/if}
	</div>
</section>

<style>
	.report {
		display: grid;
		min-height: calc(100vh - 7rem);
		place-content: center;
		padding: 2rem;
		background: radial-gradient(circle, #17313a, #080b0e 65%);
		color: #eee8dd;
		text-align: center;
	}
	p {
		color: #55d6ec;
		font:
			700 0.7rem ui-monospace,
			monospace;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}
	h1 {
		max-width: 48rem;
		margin: 0.5rem 0;
		font:
			400 clamp(2.6rem, 6vw, 5.4rem)/0.98 Georgia,
			serif;
	}
	span {
		max-width: 38rem;
		margin: 0.8rem auto;
		color: #eee8dd99;
		line-height: 1.6;
	}
	h2 {
		margin: 1rem 0 0;
		color: #eee8dd99;
		font:
			700 0.62rem ui-monospace,
			monospace;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}
	ul {
		margin: 0.4rem auto;
		padding: 0;
		color: #e2b879;
		list-style: none;
	}
	.next {
		display: block;
		margin-top: 1rem;
		font:
			400 1.15rem Georgia,
			serif;
	}
	div {
		display: flex;
		justify-content: center;
		gap: 0.8rem;
		margin-top: 1rem;
	}
	a,
	button {
		padding: 0.85rem 1.1rem;
		border: 1px solid #55d6ec;
		background: #11262e;
		color: #f1fbfc;
		text-decoration: none;
		cursor: pointer;
	}
	a.primary {
		background: #1d6d74;
		font-weight: 600;
	}
</style>
