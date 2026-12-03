<script lang="ts">
	import { resolve } from '$app/paths';
	import { onDestroy } from 'svelte';

	import { CITY_MODES, cityModeHref, type CityMode } from '$lib/city';

	import CityModeIcon from './CityModeIcon.svelte';

	let {
		current,
		locked = false,
		onOpenSummoningHouse
	}: {
		current: CityMode;
		/** True until the prologue introductions finish; only the Village is open until then. */
		locked?: boolean;
		onOpenSummoningHouse?: () => void;
	} = $props();

	let lockedHint = $state<string | null>(null);
	let hintTimer: ReturnType<typeof setTimeout> | null = null;

	onDestroy(() => {
		if (hintTimer) clearTimeout(hintTimer);
	});

	function isLocked(mode: CityMode): boolean {
		return locked && mode !== 'village';
	}

	function explainLock(event: MouseEvent, label: string): void {
		event.preventDefault();
		lockedHint = `${label} opens after the introductions. Summon three heroes and hear each one answer in the Summoning House.`;
		if (hintTimer) clearTimeout(hintTimer);
		hintTimer = setTimeout(() => (lockedHint = null), 7_000);
	}

	function openSummoningHouse(): void {
		lockedHint = null;
		onOpenSummoningHouse?.();
	}
</script>

<nav class="city-mode-dock" aria-label="City destinations" data-testid="city-mode-dock">
	{#each CITY_MODES as mode (mode.id)}
		{@const modeLocked = isLocked(mode.id)}
		<a
			href={resolve(cityModeHref(mode.id))}
			class:active={current === mode.id}
			class:locked={modeLocked}
			aria-current={current === mode.id ? 'page' : undefined}
			aria-disabled={modeLocked ? 'true' : undefined}
			aria-label={modeLocked ? `${mode.label}, locked` : undefined}
			aria-describedby={modeLocked ? 'city-mode-lock-reason' : undefined}
			title={modeLocked ? `${mode.label} opens after the introductions` : undefined}
			data-sound-cue={modeLocked ? undefined : 'menu'}
			onclick={modeLocked ? (event) => explainLock(event, mode.label) : undefined}
		>
			<span class="icon-frame"><CityModeIcon mode={mode.id} /></span>
			<span class="mode-label"
				>{mode.label}{#if modeLocked}<small>Locked</small>{/if}</span
			>
		</a>
	{/each}
	{#if locked}
		<span id="city-mode-lock-reason" class="sr-only">Opens after the introductions.</span>
	{/if}
	{#if lockedHint}
		<div class="lock-hint" role="status" data-testid="city-mode-lock-hint">
			<p>{lockedHint}</p>
			{#if onOpenSummoningHouse}
				<button type="button" onclick={openSummoningHouse}>Open Summoning House</button>
			{/if}
			<button type="button" class="dismiss" aria-label="Dismiss" onclick={() => (lockedHint = null)}
				>×</button
			>
		</div>
	{/if}
</nav>

<style>
	.city-mode-dock {
		position: relative;
		z-index: 50;
		display: grid;
		grid-template-columns: repeat(5, minmax(7.5rem, 10rem));
		justify-content: center;
		border-bottom: 1px solid rgba(194, 152, 89, 0.28);
		background:
			radial-gradient(circle at 50% 0%, rgba(31, 70, 80, 0.12), transparent 55%),
			linear-gradient(180deg, #070b0d, #030607);
	}

	a {
		position: relative;
		display: flex;
		min-width: 44px;
		min-height: 4.1rem;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		border-inline-end: 1px solid rgba(184, 143, 84, 0.2);
		color: #b99a70;
		font:
			0.72rem Georgia,
			serif;
		letter-spacing: 0.09em;
		text-decoration: none;
		text-transform: uppercase;
	}

	a:first-child {
		border-inline-start: 1px solid rgba(184, 143, 84, 0.2);
	}

	a:hover,
	a:focus-visible,
	a.active {
		color: #55d6ec;
		outline: none;
		box-shadow: inset 0 0 0 1px #3dc5de;
	}

	.icon-frame {
		display: block;
		width: 2.75rem;
		height: 2.75rem;
		overflow: hidden;
	}

	.mode-label {
		display: grid;
		justify-items: center;
	}

	.mode-label small {
		color: rgba(214, 196, 168, 0.62);
		font:
			700 0.5rem ui-monospace,
			monospace;
		letter-spacing: 0.12em;
	}

	a.locked {
		color: rgba(185, 154, 112, 0.6);
		cursor: not-allowed;
	}

	a.locked .icon-frame {
		filter: grayscale(0.85) brightness(0.6);
	}

	a.locked:hover,
	a.locked:focus-visible {
		color: #d8c29f;
		box-shadow: inset 0 0 0 1px rgba(214, 196, 168, 0.4);
	}

	.lock-hint {
		position: absolute;
		top: calc(100% + 0.5rem);
		left: 50%;
		z-index: 2;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		width: min(40rem, calc(100vw - 1.5rem));
		box-sizing: border-box;
		padding: 0.7rem 0.75rem 0.7rem 1rem;
		transform: translateX(-50%);
		border: 1px solid rgba(214, 166, 83, 0.5);
		border-left: 3px solid #d4a653;
		background: rgba(8, 9, 11, 0.96);
		box-shadow: 0 1rem 3rem rgba(0, 0, 0, 0.5);
		color: #f2e9dc;
		font-size: 0.82rem;
		line-height: 1.45;
	}

	.lock-hint p {
		flex: 1;
		margin: 0;
	}

	.lock-hint button {
		min-height: 2.75rem;
		padding: 0.5rem 0.8rem;
		border: 1px solid #54d5ca;
		background: #176b67;
		color: #fff;
		cursor: pointer;
		font-weight: 700;
		white-space: nowrap;
	}

	.lock-hint .dismiss {
		min-width: 2.75rem;
		padding: 0.5rem;
		border-color: rgba(242, 233, 220, 0.25);
		background: transparent;
		font-size: 1.1rem;
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	@media (max-width: 650px) {
		.city-mode-dock {
			position: fixed;
			right: 0;
			bottom: 0;
			left: 0;
			z-index: 80;
			grid-template-columns: repeat(5, minmax(0, 1fr));
			padding-bottom: env(safe-area-inset-bottom);
			border-top: 1px solid rgba(195, 151, 87, 0.42);
			border-bottom: 0;
			background: #04080a;
			box-shadow: 0 -1.2rem 3rem rgba(0, 0, 0, 0.46);
		}

		a {
			min-height: 5.65rem;
			flex-direction: column;
			gap: 0;
			font-size: 0.62rem;
			letter-spacing: 0.04em;
		}

		.icon-frame {
			width: 3.25rem;
			height: 3.25rem;
		}

		.lock-hint {
			top: auto;
			bottom: calc(100% + 4.4rem);
			flex-wrap: wrap;
		}

		.lock-hint p {
			flex-basis: 100%;
		}

		.lock-hint button:not(.dismiss) {
			flex: 1;
		}
	}
</style>
