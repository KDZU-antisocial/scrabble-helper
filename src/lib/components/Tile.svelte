<script lang="ts">
	import { LETTER_VALUES } from '$lib/scrabble';

	interface Props {
		letter?: string;
		/** Blank wildcard slot (no letter, faded look). */
		blank?: boolean;
		/** Render as a tile that's already on the board (different color). */
		board?: boolean;
		hideScore?: boolean;
		size?: 'sm' | 'md' | 'lg';
		class?: string;
	}

	let {
		letter = '',
		blank = false,
		board = false,
		hideScore = false,
		size = 'md',
		class: klass = ''
	}: Props = $props();

	const sizeClass = $derived(
		size === 'sm' ? 'w-7 h-7 text-base' : size === 'lg' ? 'w-14 h-14 text-3xl' : 'w-10 h-10 text-2xl'
	);

	const isEmpty = $derived(!letter || letter === '?' || letter === ' ');
	const score = $derived(blank || isEmpty ? 0 : (LETTER_VALUES[letter.toUpperCase()] ?? 0));

	const variantClass = $derived(
		blank || isEmpty ? 'tile-blank' : board ? 'tile-board' : ''
	);
</script>

<span
	class="tile {variantClass} {sizeClass} {klass}"
	aria-label={`Tile ${letter || 'blank'}${board ? ' (on board)' : ''}`}
	title={board ? 'On the board' : undefined}
>
	{#if !isEmpty}
		{letter.toUpperCase()}
	{/if}
	{#if !hideScore && !isEmpty && !blank}
		<span class="tile-score">{score}</span>
	{/if}
</span>
