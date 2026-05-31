<script lang="ts">
	import { findWords, type FoundWord } from '$lib/wordFinder';
	import Tile from './Tile.svelte';

	interface Props {
		ready: boolean;
	}

	let { ready }: Props = $props();

	let rack = $state('RETINAS');
	let pattern = $state('');
	let minLength = $state(2);
	const limit = 300;

	const sanitizedRack = $derived(rack.toUpperCase().replace(/[^A-Z?]/g, ''));

	// Normalize the pattern: uppercase letters stay; everything else (space, _, ., ?) becomes a blank slot.
	const normalizedPattern = $derived(
		pattern
			.toUpperCase()
			.split('')
			.map((ch) => (/[A-Z]/.test(ch) ? ch : ' '))
			.join('')
	);

	const results: FoundWord[] = $derived.by(() => {
		if (!ready || sanitizedRack.length === 0) return [];
		return findWords({
			rack: sanitizedRack,
			pattern: pattern || undefined,
			minLength,
			limit
		});
	});

	// Group results by word length.
	const grouped = $derived.by(() => {
		const groups = new Map<number, FoundWord[]>();
		for (const r of results) {
			const arr = groups.get(r.word.length) ?? [];
			arr.push(r);
			groups.set(r.word.length, arr);
		}
		return Array.from(groups.entries()).sort(([a], [b]) => b - a);
	});

	const totalText = $derived(
		!ready
			? 'Loading dictionary…'
			: `${results.length}${results.length === limit ? '+' : ''} word${results.length === 1 ? '' : 's'}`
	);

	function reset() {
		rack = '';
		pattern = '';
		minLength = 2;
	}
</script>

<div class="space-y-6">
	<div class="grid gap-4 md:grid-cols-2">
		<label class="block">
			<span class="mb-1 block text-sm font-medium text-amber-950 dark:text-amber-50">
				Your tiles
			</span>
			<input
				bind:value={rack}
				placeholder="e.g. RETINAS or AB?DEFG"
				spellcheck="false"
				autocapitalize="characters"
				class="input"
			/>
			<span class="mt-1 block text-xs text-amber-900/60 dark:text-amber-100/60">
				Letters in your rack. Use "?" for blank tiles.
			</span>
		</label>

		<label class="block">
			<span class="mb-1 block text-sm font-medium text-amber-950 dark:text-amber-50">
				Board tiles (optional)
			</span>
			<input
				bind:value={pattern}
				placeholder="G"
				spellcheck="false"
				autocapitalize="characters"
				class="input pattern-input"
			/>
			<span class="mt-1 block text-xs text-amber-900/60 dark:text-amber-100/60">
				Letters already on the board that your word plays through.
				Letters are pinned at their position from the left, spaces are unknown slots.
				e.g. with rack <code class="font-mono">RETINAS</code> and board tile <code class="font-mono">G</code> → GET, GAS, GAIN, GAINERS…
				Type <code class="font-mono"> G</code> (space + G) for "G at position 2".
			</span>
			{#if normalizedPattern.length > 0}
				<span class="mt-2 inline-flex flex-wrap gap-0.5 align-middle">
					{#each normalizedPattern.split('') as ch, i (i)}
						<Tile
							letter={ch === ' ' ? '' : ch}
							blank={ch === ' '}
							board={ch !== ' '}
							size="sm"
							hideScore
						/>
					{/each}
				</span>
			{/if}
		</label>

		<label class="block">
			<span class="mb-1 block text-sm font-medium text-amber-950 dark:text-amber-50">
				Minimum length
			</span>
			<input
				type="number"
				min="2"
				max="15"
				bind:value={minLength}
				class="input"
				style="letter-spacing: 0; text-transform: none;"
			/>
			<span class="mt-1 block text-xs text-amber-900/60 dark:text-amber-100/60">
				Filter out tiny words you don't care about.
			</span>
		</label>
	</div>

	<div class="flex flex-wrap items-center justify-between gap-3 border-y border-amber-900/15 py-3">
		<p class="text-sm text-amber-900/70 dark:text-amber-100/70">
			{totalText}
			{#if sanitizedRack.length > 0}
				<span class="ml-2 inline-flex items-center gap-1 align-middle">
					· rack:
					<span class="inline-flex flex-wrap gap-0.5 align-middle">
						{#each sanitizedRack.split('') as ch, i (i)}
							<Tile letter={ch === '?' ? '' : ch} blank={ch === '?'} size="sm" hideScore />
						{/each}
					</span>
				</span>
			{/if}
		</p>
		<div class="flex items-center gap-3 text-xs text-amber-900/60 dark:text-amber-100/60">
			<span class="inline-flex items-center gap-1">
				<Tile letter="A" size="sm" hideScore /> from rack
			</span>
			<span class="inline-flex items-center gap-1">
				<Tile letter="A" board size="sm" hideScore /> from board
			</span>
			<button
				type="button"
				onclick={reset}
				class="text-amber-900/70 underline-offset-2 hover:text-amber-900 hover:underline dark:text-amber-100/70 dark:hover:text-amber-100"
			>
				Reset
			</button>
		</div>
	</div>

	{#if results.length === 0}
		<div
			class="rounded-lg border border-dashed border-amber-900/30 bg-white/40 p-8 text-center text-amber-900/60 dark:bg-black/20 dark:text-amber-100/60"
		>
			{ready
				? 'No matching words yet — enter some letters above.'
				: 'Loading dictionary, hold tight…'}
		</div>
	{:else}
		<div class="space-y-6">
			{#each grouped as [len, words] (len)}
				<section>
					<h3
						class="mb-2 text-sm font-semibold uppercase tracking-wider text-amber-900/70 dark:text-amber-100/70"
					>
						{len} letters · {words.length} word{words.length === 1 ? '' : 's'}
					</h3>
					<div class="flex flex-wrap gap-2">
						{#each words as w (w.word)}
							<div
								class="flex items-center gap-2 rounded-lg border border-amber-900/15 bg-white/70 px-2 py-1.5 shadow-sm dark:border-amber-100/15 dark:bg-black/30"
							>
								<div class="flex gap-0.5">
									{#each w.word.split('') as ch, i (i)}
										<Tile
											letter={ch}
											blank={w.blankMask[i] === '1'}
											board={w.boardMask[i] === '1'}
											size="sm"
											hideScore
										/>
									{/each}
								</div>
								<span
									class="ml-1 text-xs font-semibold tabular-nums text-amber-900 dark:text-amber-100"
								>
									{w.score}
								</span>
							</div>
						{/each}
					</div>
				</section>
			{/each}
		</div>
	{/if}
</div>
