import { base } from '$app/paths';

// Loads the SOWPODS Scrabble dictionary and caches it on the module.

let _words: string[] | null = null;
let _wordSet: Set<string> | null = null;
let _loadPromise: Promise<void> | null = null;

const WORD_LIST_URL = `${base}/sowpods.txt`;

export async function loadDictionary(): Promise<void> {
	if (_words) return;
	if (_loadPromise) return _loadPromise;
	_loadPromise = (async () => {
		const res = await fetch(WORD_LIST_URL);
		if (!res.ok) throw new Error(`Failed to load dictionary: ${res.status}`);
		const text = await res.text();
		const list = text
			.split(/\r?\n/)
			.map((w) => w.trim().toUpperCase())
			.filter((w) => w.length > 0 && /^[A-Z]+$/.test(w));
		_words = list;
		_wordSet = new Set(list);
	})();
	return _loadPromise;
}

export function isDictionaryLoaded(): boolean {
	return _words !== null;
}

export function getAllWords(): string[] {
	if (!_words) throw new Error('Dictionary not loaded. Call loadDictionary() first.');
	return _words;
}

export function isWord(word: string): boolean {
	if (!_wordSet) return false;
	return _wordSet.has(word.toUpperCase());
}
