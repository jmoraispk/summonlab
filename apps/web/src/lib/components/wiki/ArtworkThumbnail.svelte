<script lang="ts">
	import type { MouseEventHandler } from 'svelte/elements';

	let {
		src,
		alt,
		width,
		height,
		loading = 'lazy',
		fetchpriority = 'auto',
		aspectRatio = '1',
		onclick
	}: {
		src: string;
		alt: string;
		width: number;
		height: number;
		loading?: 'lazy' | 'eager';
		fetchpriority?: 'high' | 'low' | 'auto';
		aspectRatio?: string;
		onclick: MouseEventHandler<HTMLButtonElement>;
	} = $props();
</script>

<button class="thumbnail" type="button" aria-label={`Enlarge ${alt}`} {onclick}>
	<img
		{src}
		{alt}
		{width}
		{height}
		{loading}
		{fetchpriority}
		style:aspect-ratio={aspectRatio}
		decoding="async"
	/>
	<span aria-hidden="true"
		><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
			><circle cx="10" cy="10" r="6" /><path d="m14.5 14.5 5 5" /></svg
		></span
	>
</button>

<style>
	.thumbnail {
		position: relative;
		display: block;
		width: 100%;
		padding: 0;
		border: 0;
		background: var(--artwork-thumbnail-background, #080b0f);
		color: #f3ead9;
		cursor: zoom-in;
	}
	.thumbnail img {
		display: block;
		width: 100%;
		height: auto;
		object-fit: contain;
	}
	.thumbnail span {
		position: absolute;
		right: 0.4rem;
		bottom: 0.4rem;
		display: grid;
		place-items: center;
		width: 1.75rem;
		height: 1.75rem;
		border-radius: 50%;
		background: #080b0fe6;
		font:
			0.65rem ui-monospace,
			monospace;
	}
	.thumbnail svg {
		width: 1rem;
		height: 1rem;
	}
	.thumbnail:focus-visible {
		outline: 2px solid var(--artwork-thumbnail-focus, #70c7d2);
		outline-offset: -3px;
	}
</style>
