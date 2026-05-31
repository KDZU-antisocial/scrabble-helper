<script lang="ts">
	import { BOARD_PREMIUMS, premiumClass, premiumLabel } from '$lib/scrabble';
	import { findWords, type FoundWord } from '$lib/wordFinder';
	import Tile from './Tile.svelte';

	type Grid = string[][];
	type Direction = 'across' | 'down';

	interface Props {
		ready: boolean;
	}

	interface SketchState {
		name: string;
		grid: Grid;
		rack: string;
	}

	interface SavedSketches {
		sketches: SketchState[];
		activeIndex: number;
	}

	const SIZE = 15;
	const STORAGE_KEY = 'scrabble-helper:sketches:v1';

	let { ready }: Props = $props();

	function emptyGrid(): Grid {
		return Array.from({ length: SIZE }, () => Array(SIZE).fill(''));
	}
	function newSketch(name = 'Untitled sketch'): SketchState {
		return { name, grid: emptyGrid(), rack: '' };
	}

	function loadSaved(): SavedSketches {
		if (typeof localStorage === 'undefined') {
			return { sketches: [newSketch()], activeIndex: 0 };
		}
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			if (raw) {
				const parsed = JSON.parse(raw) as SavedSketches;
				if (parsed && Array.isArray(parsed.sketches) && parsed.sketches.length > 0) {
					return parsed;
				}
			}
		} catch {
			// ignore
		}
		return { sketches: [newSketch()], activeIndex: 0 };
	}

	let saved = $state<SavedSketches>(loadSaved());

	const active = $derived(saved.sketches[saved.activeIndex]);

	let focus = $state({ r: 7, c: 7 });
	let direction = $state<Direction>('across');
	let length = $state(5);

	let boardEl = $state<HTMLDivElement | null>(null);

	// Persist on every change.
	$effect(() => {
		if (typeof localStorage === 'undefined') return;
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
		} catch {
			// ignore quota / unavailable
		}
	});

	function mutateActive(mutator: (s: SketchState) => SketchState) {
		const next: SavedSketches = { ...saved, sketches: saved.sketches.slice() };
		next.sketches[next.activeIndex] = mutator(next.sketches[next.activeIndex]);
		saved = next;
	}

	function setCell(r: number, c: number, value: string) {
		mutateActive((s) => {
			const grid = s.grid.map((row) => row.slice());
			grid[r][c] = value;
			return { ...s, grid };
		});
	}

	function clearBoard() {
		if (!confirm('Clear all tiles from this sketch?')) return;
		mutateActive((s) => ({ ...s, grid: emptyGrid() }));
	}

	function addSketch() {
		const name = prompt('Name for new sketch:', `Sketch ${saved.sketches.length + 1}`);
		if (name === null) return;
		saved = {
			sketches: [
				...saved.sketches,
				newSketch(name.trim() || `Sketch ${saved.sketches.length + 1}`)
			],
			activeIndex: saved.sketches.length
		};
	}

	function renameSketch() {
		const name = prompt('Rename sketch:', active.name);
		if (name === null) return;
		mutateActive((s) => ({ ...s, name: name.trim() || s.name }));
	}

	function deleteSketch() {
		if (saved.sketches.length === 1) {
			if (!confirm('This is your only sketch. Clear and rename it?')) return;
			saved = { sketches: [newSketch()], activeIndex: 0 };
			return;
		}
		if (!confirm(`Delete "${active.name}"? This cannot be undone.`)) return;
		const nextSketches = saved.sketches.filter((_, i) => i !== saved.activeIndex);
		saved = {
			sketches: nextSketches,
			activeIndex: Math.max(0, saved.activeIndex - 1)
		};
	}

	function move(dr: number, dc: number) {
		focus = {
			r: Math.max(0, Math.min(SIZE - 1, focus.r + dr)),
			c: Math.max(0, Math.min(SIZE - 1, focus.c + dc))
		};
	}

	function handleKey(e: KeyboardEvent) {
		const { key } = e;
		if (key === 'ArrowUp') {
			e.preventDefault();
			move(-1, 0);
			return;
		}
		if (key === 'ArrowDown') {
			e.preventDefault();
			move(1, 0);
			return;
		}
		if (key === 'ArrowLeft') {
			e.preventDefault();
			move(0, -1);
			return;
		}
		if (key === 'ArrowRight') {
			e.preventDefault();
			move(0, 1);
			return;
		}
		if (key === 'Tab') {
			e.preventDefault();
			direction = direction === 'across' ? 'down' : 'across';
			return;
		}
		if (key === 'Backspace' || key === 'Delete') {
			e.preventDefault();
			setCell(focus.r, focus.c, '');
			if (key === 'Backspace') {
				move(direction === 'across' ? 0 : -1, direction === 'across' ? -1 : 0);
			}
			return;
		}
		if (/^[a-zA-Z]$/.test(key)) {
			e.preventDefault();
			setCell(focus.r, focus.c, key.toUpperCase());
			move(direction === 'across' ? 0 : 1, direction === 'across' ? 1 : 0);
			return;
		}
		if (key === ' ') {
			e.preventDefault();
			setCell(focus.r, focus.c, '');
			move(direction === 'across' ? 0 : 1, direction === 'across' ? 1 : 0);
			return;
		}
	}

	const selectionCells = $derived.by(() => {
		const cells: { r: number; c: number }[] = [];
		for (let i = 0; i < length; i++) {
			const r = direction === 'down' ? focus.r + i : focus.r;
			const c = direction === 'across' ? focus.c + i : focus.c;
			if (r >= SIZE || c >= SIZE) break;
			cells.push({ r, c });
		}
		return cells;
	});

	const selectionSet = $derived(new Set(selectionCells.map(({ r, c }) => `${r},${c}`)));

	const pattern = $derived(selectionCells.map(({ r, c }) => active.grid[r][c] || '_').join(''));

	const boardLetters = $derived(pattern.replace(/_/g, ''));

	const results: FoundWord[] = $derived.by(() => {
		if (!ready || !pattern) return [];
		return findWords({
			rack: active.rack,
			pattern,
			exactLength: pattern.length,
			limit: 200
		});
	});

	function selectCell(r: number, c: number) {
		focus = { r, c };
		boardEl?.focus();
	}
</script>

<div class="grid gap-6 lg:grid-cols-[auto_1fr]">
	<div class="space-y-4">
		<div class="flex flex-wrap items-center gap-2">
			<select
				bind:value={saved.activeIndex}
				class="rounded-md border border-amber-900/20 bg-white/80 px-2 py-1.5 text-sm text-amber-950 dark:border-amber-100/20 dark:bg-black/30 dark:text-amber-50"
			>
				{#each saved.sketches as s, i (i)}
					<option value={i}>{s.name}</option>
				{/each}
			</select>
			<button type="button" class="small-btn" onclick={addSketch} title="Add a new blank sketch"
				>+ New</button
			>
			<button type="button" class="small-btn" onclick={renameSketch} title="Rename current sketch"
				>Rename</button
			>
			<button type="button" class="small-btn" onclick={deleteSketch} title="Delete current sketch"
				>Delete</button
			>
			<button type="button" class="small-btn" onclick={clearBoard} title="Clear all tiles"
				>Clear board</button
			>
		</div>

		<div
			bind:this={boardEl}
			tabindex="0"
			role="grid"
			aria-label="Scrabble board. Click a cell and type a letter. Arrow keys to move. Tab to toggle direction. Backspace to clear."
			onkeydown={handleKey}
			class="inline-block rounded-xl border-2 border-amber-900/40 bg-amber-950/10 p-2 shadow-2xl outline-none focus:ring-2 focus:ring-amber-700/40"
		>
			<div class="grid gap-[2px]" style="grid-template-columns: repeat({SIZE}, 1fr);">
				{#each active.grid as row, r (r)}
					{#each row as value, c (c)}
						{@const premium = BOARD_PREMIUMS[r][c]}
						{@const isFocused = focus.r === r && focus.c === c}
						{@const inSelection = selectionSet.has(`${r},${c}`)}
						{@const hasLetter = !!value}
						<button
							type="button"
							onclick={() => selectCell(r, c)}
							class="relative aspect-square w-9 text-xs font-semibold transition-shadow {premiumClass(
								premium
							)} {hasLetter ? 'shadow-inner' : ''} {inSelection
								? 'ring-2 ring-amber-700/70'
								: ''} {isFocused
								? 'outline outline-2 outline-offset-1 outline-amber-900 z-10'
								: ''}"
							aria-label={`Row ${r + 1}, column ${c + 1}${value ? `, ${value}` : ''}`}
						>
							{#if hasLetter}
								<span
									class="tile absolute inset-0 flex items-center justify-center text-2xl"
								>{value}</span>
							{:else}
								<span class="opacity-70">{premiumLabel(premium)}</span>
							{/if}
							{#if isFocused && !hasLetter}
								<span
									class="pointer-events-none absolute inset-0 flex items-center justify-center text-base text-amber-900/40"
									aria-hidden="true">{direction === 'across' ? '→' : '↓'}</span
								>
							{/if}
						</button>
					{/each}
				{/each}
			</div>
		</div>

		<p class="max-w-md text-xs text-amber-900/70 dark:text-amber-100/70">
			Click a cell, then type letters. Arrow keys move. <kbd class="kbd">Tab</kbd> toggles
			across/down. <kbd class="kbd">Backspace</kbd> clears.
		</p>
	</div>

	<div class="space-y-5">
		<div
			class="rounded-xl border border-amber-900/15 bg-white/60 p-4 shadow-sm dark:border-amber-100/15 dark:bg-black/20"
		>
			<h3
				class="mb-3 text-sm font-semibold uppercase tracking-wider text-amber-900/80 dark:text-amber-100/80"
			>
				What word fits here?
			</h3>

			<div class="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
				<label class="block">
					<span class="mb-1 block text-xs font-medium text-amber-950 dark:text-amber-50">
						Your rack
					</span>
					<input
						value={active.rack}
						oninput={(e) =>
							mutateActive((s) => ({ ...s, rack: (e.target as HTMLInputElement).value }))}
						placeholder="Tiles in hand — e.g. ABCDE?? (use ? for blanks)"
						spellcheck="false"
						autocapitalize="characters"
						class="input"
					/>
				</label>

				<label class="block">
					<span class="mb-1 block text-xs font-medium text-amber-950 dark:text-amber-50">
						Direction
					</span>
					<button
						type="button"
						onclick={() => (direction = direction === 'across' ? 'down' : 'across')}
						class="h-[44px] rounded-md border border-amber-900/20 bg-white/80 px-3 font-medium uppercase tracking-wider text-amber-900 hover:border-amber-700 dark:border-amber-100/20 dark:bg-black/30 dark:text-amber-50"
					>
						{direction === 'across' ? '→ Across' : '↓ Down'}
					</button>
				</label>

				<label class="block">
					<span class="mb-1 block text-xs font-medium text-amber-950 dark:text-amber-50">
						Length
					</span>
					<div
						class="flex h-[44px] items-stretch overflow-hidden rounded-md border border-amber-900/20 bg-white/80 dark:border-amber-100/20 dark:bg-black/30"
					>
						<button
							type="button"
							onclick={() => (length = Math.max(2, length - 1))}
							class="px-3 text-amber-900 hover:bg-amber-900/10 dark:text-amber-50"
							aria-label="Decrease length">−</button
						>
						<span
							class="flex w-10 items-center justify-center font-mono text-lg text-amber-900 dark:text-amber-50"
							>{length}</span
						>
						<button
							type="button"
							onclick={() => (length = Math.min(15, length + 1))}
							class="px-3 text-amber-900 hover:bg-amber-900/10 dark:text-amber-50"
							aria-label="Increase length">+</button
						>
					</div>
				</label>
			</div>

			<div class="mt-4 flex flex-wrap items-center gap-3">
				<span
					class="text-xs font-medium uppercase tracking-wider text-amber-900/70 dark:text-amber-100/70"
				>
					Pattern
				</span>
				<div class="flex flex-wrap gap-0.5">
					{#each pattern.split('') as ch, i (i)}
						<Tile
							letter={ch === '_' ? '' : ch}
							blank={ch === '_'}
							board={ch !== '_'}
							size="sm"
							hideScore
						/>
					{/each}
				</div>
				{#if boardLetters}
					<span class="text-xs text-amber-900/70 dark:text-amber-100/70">
						· {boardLetters.length} letter{boardLetters.length === 1 ? '' : 's'} from board
					</span>
				{/if}
			</div>
		</div>

		{#if !ready}
			<div
				class="rounded-lg border border-dashed border-amber-900/30 bg-white/40 p-6 text-center text-amber-900/70 dark:bg-black/20 dark:text-amber-100/70"
			>
				Loading dictionary…
			</div>
		{:else if !pattern || pattern === '_'.repeat(pattern.length)}
			<div
				class="rounded-lg border border-dashed border-amber-900/30 bg-white/40 p-6 text-center text-amber-900/70 dark:bg-black/20 dark:text-amber-100/70"
			>
				Place at least one tile in the highlighted run, or enter a rack, to see suggestions.
			</div>
		{:else if results.length === 0}
			<div
				class="rounded-lg border border-dashed border-amber-900/30 bg-white/40 p-6 text-center text-amber-900/70 dark:bg-black/20 dark:text-amber-100/70"
			>
				No dictionary words fit this pattern with the given rack.
			</div>
		{:else}
			<div
				class="rounded-xl border border-amber-900/15 bg-white/60 p-4 shadow-sm dark:border-amber-100/15 dark:bg-black/20"
			>
				<div class="mb-3 flex items-center justify-between text-sm">
					<h3 class="font-semibold uppercase tracking-wider text-amber-900/80 dark:text-amber-100/80">
						{results.length} match{results.length === 1 ? '' : 'es'}
					</h3>
					<span class="text-xs text-amber-900/60 dark:text-amber-100/60">
						sorted by score · raw letter score (no board bonuses)
					</span>
				</div>
				<div class="flex flex-wrap gap-2">
					{#each results as w (w.word)}
						<div
							class="flex items-center gap-2 rounded-lg border border-amber-900/15 bg-white/80 px-2 py-1.5 shadow-sm dark:border-amber-100/15 dark:bg-black/30"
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
							<span class="text-xs font-semibold tabular-nums text-amber-900 dark:text-amber-100">
								{w.score}
							</span>
						</div>
					{/each}
				</div>
			</div>
		{/if}
	</div>
</div>

<style>
	.small-btn {
		border-radius: 0.375rem;
		border: 1px solid rgba(120, 80, 20, 0.25);
		background: rgba(255, 255, 255, 0.7);
		padding: 0.35rem 0.55rem;
		font-size: 0.75rem;
		font-weight: 500;
		color: #6b4a10;
	}
	.small-btn:hover {
		border-color: rgba(120, 80, 20, 0.5);
		background: white;
	}
	@media (prefers-color-scheme: dark) {
		.small-btn {
			background: rgba(0, 0, 0, 0.3);
			color: #f8efd1;
			border-color: rgba(255, 255, 255, 0.15);
		}
	}
</style>
