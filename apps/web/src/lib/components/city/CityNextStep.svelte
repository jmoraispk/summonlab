<script lang="ts">
	import { resolve } from '$app/paths';
	import type { NextStep } from '$lib/next-step';

	let {
		step,
		onOpenSummoningHouse
	}: {
		step: NextStep;
		onOpenSummoningHouse: () => void;
	} = $props();

	// Hiding applies to one step only; a new step brings the guide back.
	let hiddenKey = $state<string | null>(null);
	const hidden = $derived(hiddenKey === step.key);
</script>

{#if hidden}
	<button
		class="guide-pill"
		type="button"
		data-testid="next-step-show"
		onclick={() => (hiddenKey = null)}
	>
		<span aria-hidden="true">➜</span> Next step
	</button>
{:else}
	<aside
		class="guide"
		data-testid="next-step"
		data-step={step.key}
		aria-labelledby="next-step-label"
	>
		<header>
			<p id="next-step-label">Next step</p>
			<button
				class="hide"
				type="button"
				aria-label="Hide the next step"
				onclick={() => (hiddenKey = step.key)}>Hide</button
			>
		</header>
		<p class="instruction" aria-live="polite">{step.text}</p>
		{#if step.action === 'summoning-house'}
			<button class="action" type="button" onclick={onOpenSummoningHouse}
				>{step.actionLabel} <span aria-hidden="true">→</span></button
			>
		{:else if step.action === 'tower'}
			<a class="action" href={resolve('/tower')}
				>{step.actionLabel} <span aria-hidden="true">→</span></a
			>
		{/if}
	</aside>
{/if}

<style>
	.guide,
	.guide-pill {
		position: fixed;
		right: 1.2rem;
		bottom: 5.55rem;
		z-index: 65;
	}

	.guide {
		width: min(27.6rem, calc(100vw - 2.4rem));
		padding: 0.85rem 1rem 0.95rem;
		border: 1px solid rgba(110, 214, 222, 0.45);
		background: linear-gradient(160deg, rgba(11, 26, 30, 0.96), rgba(8, 8, 9, 0.96) 70%);
		box-shadow:
			0 1.2rem 3.4rem rgba(0, 0, 0, 0.55),
			0 0 2.4rem rgba(80, 200, 214, 0.12);
		color: #f4ecdf;
	}

	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	header p {
		margin: 0;
		color: #7fdbe2;
		font-family: ui-monospace, monospace;
		font-size: 0.6rem;
		letter-spacing: 0.16em;
		text-transform: uppercase;
	}

	.hide {
		padding: 0.2rem 0.4rem;
		border: 0;
		background: transparent;
		color: rgba(244, 236, 223, 0.55);
		font-size: 0.72rem;
		cursor: pointer;
	}

	.hide:hover,
	.hide:focus-visible {
		color: #f4ecdf;
	}

	.instruction {
		margin: 0.4rem 0 0;
		font:
			400 1.02rem/1.4 Georgia,
			serif;
	}

	.action {
		display: inline-flex;
		gap: 0.45rem;
		align-items: center;
		min-height: 2.5rem;
		margin-top: 0.75rem;
		padding: 0.5rem 0.95rem;
		border: 1px solid #6ed6de;
		background: #1d6d74;
		color: #f4fbfb;
		font-size: 0.88rem;
		font-weight: 600;
		text-decoration: none;
		cursor: pointer;
	}

	.action:hover,
	.action:focus-visible {
		background: #258690;
	}

	.guide-pill {
		display: inline-flex;
		gap: 0.4rem;
		align-items: center;
		min-height: 2.4rem;
		padding: 0.45rem 0.9rem;
		border: 1px solid rgba(110, 214, 222, 0.6);
		background: rgba(8, 18, 20, 0.95);
		color: #f4ecdf;
		font-size: 0.82rem;
		cursor: pointer;
	}

	.guide-pill span {
		color: #7fdbe2;
	}

	@media (max-width: 650px) {
		/* The phone map is short; the guide uses the free space under it. */
		.guide,
		.guide-pill {
			position: relative;
			right: auto;
			bottom: auto;
			z-index: auto;
			width: auto;
			margin: 0.2rem 0.3rem 0;
		}

		.guide-pill {
			width: calc(100% - 0.6rem);
			justify-content: center;
		}

		/* Clear the objective chip that floats above the phone dock. */
		.guide:last-child,
		.guide-pill:last-child {
			margin-bottom: 3.6rem;
		}
	}
</style>
