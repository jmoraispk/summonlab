<script lang="ts">
	let {
		grouping,
		label,
		onchange
	}: {
		grouping: 'rank' | 'type';
		label: string;
		onchange: (value: 'rank' | 'type') => void;
	} = $props();
</script>

<div class="grouping-controls" role="group" aria-label={label}>
	<button type="button" aria-pressed={grouping === 'rank'} onclick={() => onchange('rank')}>
		Show per rank
	</button>
	<button type="button" aria-pressed={grouping === 'type'} onclick={() => onchange('type')}>
		Show per type
	</button>
</div>

<style>
	.grouping-controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	button {
		min-height: 2.75rem;
		padding: 0.5rem 1rem;
		border: 1px solid var(--line);
		border-radius: 0.2rem;
		background: #090805;
		color: #e5aa73;
		font:
			0.76rem/1.4 ui-monospace,
			monospace;
		cursor: pointer;
	}
	button:hover,
	button[aria-pressed='true'] {
		border-color: #bb7746;
		background: #21180f;
		color: var(--paper);
	}
	button:focus-visible {
		outline: 2px solid #e5aa73;
		outline-offset: 3px;
	}
</style>
