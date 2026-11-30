<script lang="ts">
	import ArtworkDialog from './ArtworkDialog.svelte';
	import ArtworkThumbnail from './ArtworkThumbnail.svelte';
	import type { ArtworkImage } from './artwork-image';

	let {
		src,
		sourcePath,
		alt,
		width,
		height,
		loading = 'lazy',
		fetchpriority = 'auto',
		gallery
	}: ArtworkImage & {
		width: number;
		height: number;
		loading?: 'lazy' | 'eager';
		fetchpriority?: 'high' | 'low' | 'auto';
		gallery?: readonly ArtworkImage[];
	} = $props();

	const images = $derived(gallery?.length ? gallery : [{ src, sourcePath, alt }]);
	let viewer: ReturnType<typeof ArtworkDialog>;
</script>

<ArtworkThumbnail
	{src}
	{alt}
	{width}
	{height}
	{loading}
	{fetchpriority}
	onclick={(event) =>
		viewer.openAt(
			Math.max(
				0,
				images.findIndex((image) => image.sourcePath === sourcePath)
			),
			event.currentTarget
		)}
/>
<ArtworkDialog bind:this={viewer} {images} />
