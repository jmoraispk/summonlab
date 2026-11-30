<script lang="ts">
	import { repositoryArtFallbackUrl, repositoryArtUrl } from '$lib/asset-url';
	import { tick } from 'svelte';
	import type { ArtworkImage } from './artwork-image';

	let { images }: { images: readonly ArtworkImage[] } = $props();
	let dialog: HTMLDialogElement;
	let viewport = $state<HTMLDivElement>();
	let opened = $state(false);
	let zoom = $state(1);
	let imageIndex = $state(0);
	const current = $derived(images[imageIndex]);
	let opener: HTMLButtonElement | undefined;
	let loaded = $state(false);
	let dismissStart: { x: number; y: number } | undefined;
	// The original from the bucket, then GitHub's Git LFS copy, then the smaller preview.
	const sources = $derived(
		current?.sourcePath
			? [
					...new Set([
						repositoryArtUrl(current.sourcePath),
						repositoryArtFallbackUrl(current.sourcePath),
						current.src
					])
				]
			: current
				? [current.src]
				: []
	);
	let attempt = $state(0);
	let previewFailed = $state(false);
	const sourceFailed = $derived(attempt >= sources.length - 1);

	function isEmptyArea(event: MouseEvent | PointerEvent) {
		const target = event.target;
		if (target === dialog) return true;
		if (!(target instanceof HTMLElement)) return false;
		if (target.classList.contains('gallery-stage')) return true;
		if (!(target instanceof HTMLImageElement) || !target.naturalWidth) return false;
		// object-fit leaves letterboxing inside the image element's bounds.
		const bounds = target.getBoundingClientRect();
		const scale = Math.min(
			bounds.width / target.naturalWidth,
			bounds.height / target.naturalHeight
		);
		const insetX = (bounds.width - target.naturalWidth * scale) / 2;
		const insetY = (bounds.height - target.naturalHeight * scale) / 2;
		return (
			event.clientX < bounds.left + insetX ||
			event.clientX > bounds.right - insetX ||
			event.clientY < bounds.top + insetY ||
			event.clientY > bounds.bottom - insetY
		);
	}

	function beginDismiss(event: PointerEvent) {
		dismissStart = isEmptyArea(event) ? { x: event.clientX, y: event.clientY } : undefined;
	}

	function dismissEmptyArea(event: MouseEvent) {
		const start = dismissStart;
		dismissStart = undefined;
		if (
			start &&
			Math.hypot(event.clientX - start.x, event.clientY - start.y) < 5 &&
			isEmptyArea(event)
		) {
			dialog.close();
		}
	}

	export async function openAt(index: number, trigger: HTMLButtonElement) {
		if (!images[index] || opened) return;
		opener = trigger;
		imageIndex = index;
		opened = true;
		resetImage();
		await tick();
		dialog.showModal();
	}

	function close() {
		opened = false;
		opener?.focus({ preventScroll: true });
		opener = undefined;
	}

	function resetImage() {
		zoom = 1;
		attempt = 0;
		loaded = false;
		previewFailed = false;
	}

	async function navigate(direction: number) {
		const next = imageIndex + direction;
		if (next < 0 || next >= images.length) return;
		imageIndex = next;
		resetImage();
		await tick();
		viewport?.scrollTo(0, 0);
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		if (event.target === viewport && zoom > 1) return;
		if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
			event.preventDefault();
			void navigate(event.key === 'ArrowLeft' ? -1 : 1);
		}
	}

	async function changeZoom(next: number) {
		const area = viewport;
		if (!area) return;
		const centerX = (area.scrollLeft + area.clientWidth / 2) / zoom;
		const centerY = (area.scrollTop + area.clientHeight / 2) / zoom;
		zoom = next;
		await tick();
		area.scrollLeft = centerX * zoom - area.clientWidth / 2;
		area.scrollTop = centerY * zoom - area.clientHeight / 2;
	}
</script>

<dialog
	bind:this={dialog}
	class="artwork-dialog"
	aria-label={current?.alt}
	onclose={close}
	onkeydown={handleKeydown}
	onpointerdown={beginDismiss}
	onpointercancel={() => (dismissStart = undefined)}
	onclick={dismissEmptyArea}
>
	{#if opened && current}
		<header>
			<strong>{current.alt}</strong>
			<button type="button" onclick={() => dialog.close()} aria-label="Close image">Close ×</button>
		</header>
		<div class="controls" role="group" aria-label="Image zoom">
			<button
				type="button"
				disabled={zoom === 1}
				onclick={() => changeZoom(zoom - 0.5)}
				aria-label="Zoom out">−</button
			>
			<span role="status">{Math.round(zoom * 100)}%</span>
			<button
				type="button"
				disabled={zoom === 4}
				onclick={() => changeZoom(zoom + 0.5)}
				aria-label="Zoom in">+</button
			>
			<button type="button" onclick={() => changeZoom(1)}>Fit image</button>
		</div>
		<div class="gallery-position" aria-live="polite">{imageIndex + 1} / {images.length}</div>
		<div class="gallery-stage">
			<button
				class="previous"
				type="button"
				aria-label="Previous image"
				disabled={imageIndex === 0}
				onclick={() => navigate(-1)}>‹</button
			>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable artwork needs keyboard focus for native arrow/Page scrolling.) -->
			<div
				class="viewport"
				bind:this={viewport}
				tabindex="0"
				role="region"
				aria-label="Enlarged artwork; scroll to inspect when zoomed"
			>
				{#key sources[attempt]}
					<img
						src={sources[attempt]}
						alt={current.alt}
						style:width={`${zoom * 100}%`}
						style:height={`${zoom * 100}%`}
						onload={() => (loaded = true)}
						onerror={() => {
							if (sourceFailed) previewFailed = true;
							else attempt += 1;
						}}
					/>
				{/key}
			</div>
			<button
				class="next"
				type="button"
				aria-label="Next image"
				disabled={imageIndex === images.length - 1}
				onclick={() => navigate(1)}>›</button
			>
		</div>
		{#if previewFailed || !loaded || (sourceFailed && current.sourcePath)}
			<p aria-live="polite">
				{#if previewFailed}Image unavailable.
				{:else if loaded}Original image unavailable. Showing the smaller preview.
				{:else if !current.sourcePath}Loading image…
				{:else if sourceFailed}Loading preview…
				{:else}Loading original image…{/if}
			</p>
		{/if}
	{/if}
</dialog>

<style>
	.artwork-dialog {
		width: min(90rem, calc(100vw - 2rem));
		max-width: none;
		max-height: calc(100dvh - 2rem);
		padding: 1rem;
		border: 1px solid #47616b;
		border-radius: 0.5rem;
		background: #080b0f;
		color: #f3ead9;
		box-sizing: border-box;
	}
	.artwork-dialog::backdrop {
		background: #010304e6;
	}
	header {
		display: grid;
		grid-template-columns: 5.5rem minmax(0, 1fr) 5.5rem;
		align-items: center;
		gap: 0.5rem;
	}
	header button {
		grid-column: 3;
		justify-self: end;
	}
	strong {
		grid-column: 2;
		min-width: 0;
		text-align: center;
		overflow-wrap: anywhere;
		font:
			1.25rem Georgia,
			serif;
	}
	.controls {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-block: 0.75rem;
	}
	.controls span {
		min-width: 3rem;
		text-align: center;
		font:
			0.8rem ui-monospace,
			monospace;
	}
	button {
		min-height: 2.75rem;
		padding: 0.65rem 0.8rem;
		border: 1px solid #47616b;
		border-radius: 0.25rem;
		background: #131c22;
		color: #bcebf0;
		font:
			0.8rem ui-monospace,
			monospace;
		cursor: pointer;
		box-sizing: border-box;
	}
	button:disabled {
		opacity: 0.45;
		cursor: default;
	}
	.gallery-position {
		margin-bottom: 0.4rem;
		color: #b3b9bc;
		text-align: center;
		font:
			0.75rem ui-monospace,
			monospace;
	}
	.gallery-stage {
		display: grid;
		grid-template-columns: 2.75rem minmax(0, 1fr) 2.75rem;
		align-items: center;
		gap: 0.25rem;
	}
	button.previous,
	button.next {
		width: 2.75rem;
		padding: 0;
		font:
			2rem/1 Georgia,
			serif;
	}
	.viewport {
		height: min(65dvh, 60rem);
		overflow: auto;
		background: #030507;
	}
	.viewport img {
		display: block;
		max-width: none;
		object-fit: contain;
	}
	p {
		margin: 0.65rem 0 0;
		color: #b3b9bc;
		font:
			0.75rem/1.4 ui-monospace,
			monospace;
	}
	@media (max-width: 40rem) {
		.artwork-dialog {
			width: calc(100vw - 1rem);
			padding: 0.75rem;
		}
		strong {
			font-size: 1rem;
		}
		.viewport {
			height: 55dvh;
		}
	}
</style>
