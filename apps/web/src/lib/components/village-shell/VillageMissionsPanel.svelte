<script lang="ts">
	import { resolve } from '$app/paths';
	import type { CampaignObjectiveProjection } from '@summonlab/contracts';

	let { objectives }: { objectives: CampaignObjectiveProjection } = $props();

	// Where each objective is worked on. Missions opens after the prologue, so only campaign steps
	// that happen in another City screen need a way there.
	const OBJECTIVE_ACTIONS: Readonly<
		Record<string, { label: string; path: '/tower' | '/village' }>
	> = {
		'forge-the-starter-arms': { label: 'Go to the Tower', path: '/tower' },
		'recover-the-first-ember': { label: 'Go to the Tower', path: '/tower' },
		'bind-the-first-promise': { label: 'Choose in the Village', path: '/village' },
		'cross-the-tower-threshold': { label: 'Go to the Tower', path: '/tower' }
	};

	// Objectives that cannot be worked on in campaigns yet are not counted against the player.
	const openCount = $derived(
		objectives.objectives.filter((objective) => objective.status !== 'unavailable').length
	);
	const notOpenCount = $derived(objectives.objectives.length - openCount);
	const allOpenDone = $derived(
		openCount > 0 &&
			objectives.objectives.every(
				(objective) => objective.status === 'complete' || objective.status === 'unavailable'
			)
	);
</script>

<section class="mission-ledger" data-testid="village-missions" aria-labelledby="missions-title">
	<header>
		<p data-testid="missions-count">
			Campaign objectives · {objectives.completedCount} of {openCount} complete{notOpenCount > 0
				? ` · ${notOpenCount} not open yet`
				: ''}
		</p>
		<h1 id="missions-title">What the company is trying to do</h1>
		<span
			>Work through these in order. Each one opens the next; the current one is highlighted.</span
		>
	</header>

	{#if allOpenDone}
		<aside class="all-done" data-testid="missions-all-done" aria-labelledby="all-done-title">
			<p>Every open objective is done</p>
			<h2 id="all-done-title">What to do until new objectives arrive</h2>
			<ul>
				<li>Explore Floor 01 again for experience, gear, and materials.</li>
				<li>
					Look after the company in the Village: select a hero on the map to send them to rest or to
					train.
				</li>
			</ul>
			<div>
				<a class="objective-action" href={resolve('/tower')}
					>Go to the Tower <span aria-hidden="true">→</span></a
				>
				<a class="quiet-action" href={resolve('/village')}>Back to the Village</a>
			</div>
			<small>New objectives come with later floors.</small>
		</aside>
	{/if}

	<div class="objectives">
		{#each objectives.objectives as objective, index (objective.objectiveId)}
			<article
				class:current={objective.status === 'current'}
				class:complete={objective.status === 'complete'}
				class:unavailable={objective.status === 'unavailable'}
				data-objective-status={objective.status}
			>
				<div class="ordinal">{String(index + 1).padStart(2, '0')}</div>
				<div class="copy">
					<p>{objective.chapter}</p>
					<h2>{objective.title}</h2>
					<span>{objective.detail}</span>
					{#if objective.evidence[0]}<small>{objective.evidence[0]}</small>{/if}
					{#if objective.status === 'current' && OBJECTIVE_ACTIONS[objective.objectiveId]}
						<a
							class="objective-action"
							data-testid="mission-action"
							href={resolve(OBJECTIVE_ACTIONS[objective.objectiveId]!.path)}
							>{OBJECTIVE_ACTIONS[objective.objectiveId]!.label}
							<span aria-hidden="true">→</span></a
						>
					{:else if objective.status === 'locked' && index > 0}
						<em class="unlock-hint">Opens after “{objectives.objectives[index - 1]!.title}”.</em>
					{/if}
				</div>
				<strong
					>{objective.status === 'complete'
						? 'Complete'
						: objective.status === 'current'
							? 'Current'
							: objective.status === 'unavailable'
								? 'Not open yet'
								: 'Locked'}</strong
				>
			</article>
		{/each}
	</div>
</section>

<style>
	.mission-ledger {
		min-height: calc(100vh - 8.55rem);
		padding: clamp(2rem, 5vw, 5rem) clamp(1rem, 6vw, 7rem) 9rem;
		background:
			linear-gradient(90deg, rgba(192, 123, 54, 0.035) 1px, transparent 1px) 0 0 / 5rem 100%,
			linear-gradient(180deg, #121116, #08090c 75%);
	}

	header,
	.objectives {
		max-width: 66rem;
		margin-right: auto;
		margin-left: auto;
	}

	header {
		margin-bottom: 2rem;
	}

	p {
		margin: 0 0 0.55rem;
		color: #c77b3a;
		font-family: ui-monospace, monospace;
		font-size: 0.6rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}

	h1,
	h2 {
		margin: 0;
		font-family: Georgia, serif;
		font-weight: 400;
	}

	h1 {
		max-width: 48rem;
		font-size: clamp(2.2rem, 5vw, 4.8rem);
		line-height: 0.95;
	}

	header > span {
		display: block;
		max-width: 37rem;
		margin-top: 1.2rem;
		color: rgba(239, 233, 221, 0.45);
		font:
			italic 0.92rem/1.55 Georgia,
			serif;
	}

	.objectives {
		border-top: 1px solid rgba(240, 207, 145, 0.16);
	}

	article {
		display: grid;
		grid-template-columns: 4.5rem minmax(0, 1fr) 6rem;
		align-items: start;
		gap: 1.2rem;
		padding: 1.35rem 0;
		border-bottom: 1px solid rgba(240, 207, 145, 0.1);
		opacity: 0.42;
	}

	article.current,
	article.complete {
		opacity: 1;
	}

	article.current {
		background: linear-gradient(90deg, rgba(192, 102, 42, 0.11), transparent 70%);
		box-shadow: inset 2px 0 #cc7138;
	}

	.ordinal {
		padding-left: 1.1rem;
		color: rgba(237, 202, 137, 0.42);
		font:
			1.7rem Georgia,
			serif;
	}

	h2 {
		font-size: 1.4rem;
	}

	.copy > span,
	.copy small {
		display: block;
		color: rgba(239, 233, 221, 0.53);
		font-size: 0.76rem;
		line-height: 1.5;
	}

	.copy small {
		margin-top: 0.5rem;
		color: rgba(211, 159, 80, 0.6);
	}

	.objective-action {
		display: inline-flex;
		gap: 0.45rem;
		align-items: center;
		min-height: 2.4rem;
		margin-top: 0.8rem;
		padding: 0.45rem 0.95rem;
		border: 1px solid #6ed6de;
		background: #1d6d74;
		color: #f4fbfb;
		font-size: 0.84rem;
		font-weight: 600;
		text-decoration: none;
	}

	.objective-action:hover,
	.objective-action:focus-visible {
		background: #258690;
	}

	.all-done {
		max-width: 66rem;
		margin: 0 auto 2rem;
		padding: 1.2rem 1.4rem 1.3rem;
		border: 1px solid rgba(133, 155, 122, 0.45);
		background: linear-gradient(90deg, rgba(133, 155, 122, 0.12), rgba(8, 9, 12, 0.4) 75%);
	}

	.all-done p {
		color: #a7c09a;
	}

	.all-done ul {
		margin: 0.7rem 0 0;
		padding-left: 1.1rem;
		color: rgba(239, 233, 221, 0.78);
		font-size: 0.86rem;
		line-height: 1.6;
	}

	.all-done div {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		align-items: center;
	}

	.all-done small {
		display: block;
		margin-top: 0.8rem;
		color: rgba(239, 233, 221, 0.45);
		font-size: 0.74rem;
	}

	.quiet-action {
		display: inline-flex;
		align-items: center;
		min-height: 2.4rem;
		margin-top: 0.8rem;
		padding: 0.45rem 0.95rem;
		border: 1px solid rgba(239, 233, 221, 0.3);
		color: #f4fbfb;
		font-size: 0.84rem;
		text-decoration: none;
	}

	.quiet-action:hover,
	.quiet-action:focus-visible {
		border-color: #6ed6de;
	}

	.unlock-hint {
		display: block;
		margin-top: 0.45rem;
		color: rgba(239, 233, 221, 0.62);
		font-size: 0.74rem;
	}

	article > strong {
		padding-top: 0.35rem;
		color: rgba(239, 233, 221, 0.34);
		font-size: 0.58rem;
		letter-spacing: 0.1em;
		text-align: right;
		text-transform: uppercase;
	}

	article.current > strong {
		color: #e2a15d;
	}

	article.complete > strong {
		color: #859b7a;
	}

	article.unavailable {
		opacity: 0.58;
	}

	article.unavailable h2 {
		text-decoration: line-through;
		text-decoration-color: rgba(239, 233, 221, 0.32);
	}

	@media (max-width: 650px) {
		.mission-ledger {
			padding-bottom: 11rem;
		}

		article {
			grid-template-columns: 2.6rem minmax(0, 1fr);
			gap: 0.7rem;
		}

		.ordinal {
			padding-left: 0.55rem;
			font-size: 1.1rem;
		}

		article > strong {
			grid-column: 2;
			text-align: left;
		}
	}
</style>
