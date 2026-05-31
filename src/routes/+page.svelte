<script lang="ts">
	import { onMount } from 'svelte';
	import { loadDictionary } from '$lib/dictionary';
	import WordFinder from '$lib/components/WordFinder.svelte';
	import Sketchbook from '$lib/components/Sketchbook.svelte';

	type Tab = 'finder' | 'sketchbook';

	let tab = $state<Tab>('finder');
	let ready = $state(false);
	let error = $state<string | null>(null);

	onMount(async () => {
		try {
			await loadDictionary();
			ready = true;
		} catch (e: unknown) {
			error = e instanceof Error ? e.message : String(e);
		}
	});
</script>

<div class="mx-auto max-w-6xl px-4 py-8 sm:py-12">
	<header class="mb-8 flex flex-wrap items-end justify-between gap-4">
		<div>
			<h1
				class="font-display text-4xl font-bold tracking-tight text-amber-950 dark:text-amber-50"
				style="font-family: var(--font-display);"
			>
				Scrabble Helper
			</h1>
			<p class="mt-1 text-sm text-amber-900/70 dark:text-amber-100/70">
				Find words from your rack, and sketch out board ideas.
			</p>
		</div>
		<nav
			class="flex rounded-lg border border-amber-900/20 bg-white/70 p-1 shadow-sm dark:border-amber-100/20 dark:bg-black/30"
		>
			<button
				type="button"
				onclick={() => (tab = 'finder')}
				class="tab-btn {tab === 'finder' ? 'tab-btn-active' : ''}">Word Finder</button
			>
			<button
				type="button"
				onclick={() => (tab = 'sketchbook')}
				class="tab-btn {tab === 'sketchbook' ? 'tab-btn-active' : ''}">Sketchbook</button
			>
		</nav>
	</header>

	{#if error}
		<div class="mb-6 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
			Couldn't load the dictionary: {error}
		</div>
	{/if}

	<main>
		{#if tab === 'finder'}
			<WordFinder {ready} />
		{:else}
			<Sketchbook {ready} />
		{/if}
	</main>

	<footer
		class="mt-12 border-t border-amber-900/15 pt-4 text-center text-xs text-amber-900/60 dark:border-amber-100/15 dark:text-amber-100/60"
	>
		Dictionary: SOWPODS (267,751 words). Scores are letter-only and do not include board premiums.
	</footer>
</div>

<style>
	.tab-btn {
		border-radius: 0.375rem;
		padding: 0.35rem 1rem;
		font-size: 0.875rem;
		font-weight: 500;
		color: rgba(120, 80, 20, 0.85);
		transition: all 0.15s;
	}
	.tab-btn:hover {
		color: rgba(120, 80, 20, 1);
	}
	.tab-btn-active {
		background: #6b4a10;
		color: #fff8e1;
		box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
	}
	@media (prefers-color-scheme: dark) {
		.tab-btn {
			color: rgba(245, 230, 200, 0.85);
		}
		.tab-btn:hover {
			color: #fff8e1;
		}
	}
</style>
