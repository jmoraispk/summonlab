<script lang="ts">
	import type { CityFirstEmber, CityFirstEmberFacility } from '$lib/city';

	let {
		firstEmber,
		onBind
	}: {
		firstEmber: CityFirstEmber;
		onBind: (buildingId: CityFirstEmberFacility) => Promise<void>;
	} = $props();

	// Effects mirror FIRST_EMBER_MODIFIERS in the engine's settlement society rules.
	const OPTIONS = [
		{
			buildingId: 'kitchen',
			name: 'Kitchen',
			purpose: 'Feed everyone',
			effect: 'Hunger recovers faster (+15).'
		},
		{
			buildingId: 'dormitory',
			name: 'Dormitory',
			purpose: 'Protect recovery',
			effect: 'Fatigue (+20) and health (+5) recover faster.'
		},
		{
			buildingId: 'training-ground',
			name: 'Training Ground',
			purpose: 'Prepare for the Tower',
			effect: 'Training gives more hero (+4) and sword (+3) experience, but injuries come sooner.'
		}
	] as const;

	const STANCE = {
		support: 'supports it',
		accept: 'accepts it',
		question: 'questions it',
		oppose: 'objects to it'
	} as const;

	let selected = $state<CityFirstEmberFacility | null>(null);
	let pending = $state(false);
	let errorMessage = $state('');
	let deferred = $state(false);
	let justBound = $state(false);

	const selectedOption = $derived(OPTIONS.find((option) => option.buildingId === selected) ?? null);
	const boundOption = $derived(
		OPTIONS.find((option) => option.buildingId === firstEmber.buildingId) ?? null
	);

	async function confirm() {
		if (!selected || pending) return;
		pending = true;
		errorMessage = '';
		try {
			await onBind(selected);
			justBound = true;
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : 'The First Ember did not take hold.';
		} finally {
			pending = false;
		}
	}
</script>

{#if firstEmber.status === 'available' && deferred}
	<button
		class="ember-pill"
		type="button"
		data-testid="first-ember-reopen"
		onclick={() => (deferred = false)}
	>
		<span aria-hidden="true">◆</span> Choose what the First Ember powers
	</button>
{:else if firstEmber.status === 'available'}
	<section class="ember-choice" data-testid="first-ember-choice" aria-labelledby="ember-title">
		<header>
			<p>First Ember · one-time choice</p>
			<h2 id="ember-title">Choose what the Ember powers</h2>
			<span
				>The company brought the First Ember home. It can power one building, for good. Each hero
				will react to what you pick.</span
			>
		</header>
		<div class="options" role="group" aria-label="Buildings the Ember can power">
			{#each OPTIONS as option (option.buildingId)}
				<button
					type="button"
					aria-pressed={selected === option.buildingId}
					data-ember-option={option.buildingId}
					disabled={pending}
					onclick={() => {
						selected = option.buildingId;
						errorMessage = '';
					}}
				>
					<strong>{option.name}</strong>
					<em>{option.purpose}</em>
					<small>{option.effect}</small>
				</button>
			{/each}
		</div>
		<footer>
			{#if selectedOption}
				<p class="confirm-copy">Power the {selectedOption.name}? This can't be undone.</p>
				<button class="primary" type="button" disabled={pending} onclick={confirm}
					>{pending ? 'Binding…' : `Power the ${selectedOption.name}`}</button
				>
			{:else}
				<p class="confirm-copy">Pick a building to see its effect, then confirm.</p>
			{/if}
			<button class="quiet" type="button" disabled={pending} onclick={() => (deferred = true)}
				>Decide later</button
			>
		</footer>
		{#if errorMessage}<p class="error" role="alert">{errorMessage}</p>{/if}
	</section>
{:else if firstEmber.status === 'committed' && justBound && boundOption}
	<section
		class="ember-choice result"
		data-testid="first-ember-result"
		aria-labelledby="ember-result-title"
	>
		<header aria-live="polite">
			<p>First Ember · bound</p>
			<h2 id="ember-result-title">
				The First Ember now powers the {boundOption.name}.
			</h2>
			<span>{boundOption.effect}</span>
		</header>
		{#if firstEmber.reactions.length}
			<ul aria-label="How the company reacted">
				{#each firstEmber.reactions as reaction (reaction.heroId)}
					<li data-stance={reaction.stance}>
						<strong>{reaction.name}</strong>
						{STANCE[reaction.stance]}.
					</li>
				{/each}
			</ul>
		{/if}
		<footer>
			<button class="quiet" type="button" onclick={() => (justBound = false)}>Close</button>
		</footer>
	</section>
{/if}

<style>
	.ember-choice,
	.ember-pill {
		position: fixed;
		top: 5.4rem;
		left: 50%;
		z-index: 45;
		transform: translateX(-50%);
	}

	.ember-choice {
		width: min(46rem, calc(100% - 1.8rem));
		padding: 1.15rem 1.25rem 1rem;
		border: 1px solid rgba(239, 170, 92, 0.45);
		background: linear-gradient(160deg, rgba(31, 20, 12, 0.97), rgba(9, 9, 10, 0.97) 70%);
		box-shadow:
			0 0 0 1px rgba(0, 0, 0, 0.6),
			0 1.4rem 4rem rgba(0, 0, 0, 0.6),
			0 0 3rem rgba(226, 132, 61, 0.18);
		color: #f4ecdf;
	}

	header p {
		margin: 0 0 0.35rem;
		color: #e2a15d;
		font-family: ui-monospace, monospace;
		font-size: 0.6rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}

	h2 {
		margin: 0;
		font:
			400 1.55rem/1.15 Georgia,
			serif;
	}

	header span {
		display: block;
		margin-top: 0.4rem;
		color: rgba(244, 236, 223, 0.72);
		font-size: 0.86rem;
		line-height: 1.45;
	}

	.options {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.6rem;
		margin-top: 0.9rem;
	}

	.options button {
		display: grid;
		gap: 0.25rem;
		align-content: start;
		padding: 0.75rem 0.8rem;
		border: 1px solid rgba(239, 201, 129, 0.22);
		background: rgba(10, 10, 10, 0.75);
		color: inherit;
		text-align: left;
		cursor: pointer;
	}

	.options button:hover,
	.options button:focus-visible {
		border-color: rgba(239, 170, 92, 0.7);
	}

	.options button[aria-pressed='true'] {
		border-color: #e2a15d;
		background: rgba(102, 54, 20, 0.55);
		box-shadow: inset 0 0 0 1px #e2a15d;
	}

	.options strong {
		font:
			400 1.05rem Georgia,
			serif;
	}

	.options em {
		color: #e2a15d;
		font-size: 0.74rem;
		font-style: normal;
		letter-spacing: 0.04em;
	}

	.options small {
		color: rgba(244, 236, 223, 0.7);
		font-size: 0.76rem;
		line-height: 1.4;
	}

	footer {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		align-items: center;
		justify-content: flex-end;
		margin-top: 0.85rem;
	}

	.confirm-copy {
		flex: 1 1 14rem;
		margin: 0;
		color: rgba(244, 236, 223, 0.78);
		font-size: 0.82rem;
	}

	footer button {
		min-height: 2.5rem;
		padding: 0.55rem 1rem;
		border: 1px solid rgba(239, 201, 129, 0.3);
		background: transparent;
		color: #f4ecdf;
		cursor: pointer;
	}

	footer .primary {
		border-color: #e2a15d;
		background: #b8652c;
		color: #120b06;
		font-weight: 600;
	}

	footer button:disabled {
		cursor: progress;
		opacity: 0.6;
	}

	.error {
		margin: 0.6rem 0 0;
		color: #ff9d86;
		font-size: 0.82rem;
	}

	ul {
		display: grid;
		gap: 0.3rem;
		margin: 0.8rem 0 0;
		padding: 0;
		list-style: none;
		font-size: 0.86rem;
	}

	li strong {
		font-weight: 600;
	}

	li[data-stance='support'] strong,
	li[data-stance='accept'] strong {
		color: #a9c59b;
	}

	li[data-stance='question'] strong {
		color: #e2c35d;
	}

	li[data-stance='oppose'] strong {
		color: #ff9d86;
	}

	.ember-pill {
		display: inline-flex;
		gap: 0.45rem;
		align-items: center;
		min-height: 2.6rem;
		padding: 0.5rem 1rem;
		border: 1px solid #e2a15d;
		background: rgba(31, 20, 12, 0.95);
		color: #f4ecdf;
		font-size: 0.86rem;
		cursor: pointer;
		box-shadow: 0 0.8rem 2.4rem rgba(0, 0, 0, 0.5);
	}

	.ember-pill span {
		color: #e2a15d;
	}

	@media (max-width: 650px) {
		/* The phone map is short; use the free space under it instead of covering it. */
		.ember-choice,
		.ember-pill {
			position: relative;
			top: auto;
			left: auto;
			z-index: auto;
			transform: none;
		}

		.ember-choice {
			width: auto;
			margin: 0.2rem 0.3rem 0;
			padding: 0.9rem;
		}

		.ember-pill {
			width: calc(100% - 0.6rem);
			margin: 0.2rem 0.3rem 0;
		}

		/* Clear the objective chip that floats above the phone dock. */
		.ember-choice:last-child,
		.ember-pill:last-child {
			margin-bottom: 3.6rem;
		}

		h2 {
			font-size: 1.25rem;
		}

		.options {
			grid-template-columns: 1fr;
		}
	}
</style>
