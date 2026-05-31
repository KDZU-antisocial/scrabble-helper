import { getAllWords } from './dictionary';
import { scoreWord } from './scrabble';

export interface FinderQuery {
	/** Letters in your rack, A–Z. Use '?' for blanks. Case-insensitive. */
	rack: string;
	/**
	 * Optional pattern — letters at fixed positions, spaces (or '_', '.', '?')
	 * for unknown slots. Pattern letters represent tiles ALREADY on the board:
	 * they pin a position AND they don't consume rack tiles.
	 *
	 * The pattern's length is the MINIMUM word length. Words longer than the
	 * pattern are allowed; the extra positions are appended to the right and
	 * filled from the rack.
	 *
	 * Example: rack = "RETINAS", pattern = "G" finds GET, GAS, GAIN, GAINER,
	 * GAINERS, GAINEST, etc.
	 */
	pattern?: string;
	/**
	 * Optional: limit results to exactly this word length. If unset, words
	 * may be anywhere from `pattern.length` (or 2) up to `rack + pattern`
	 * letters long.
	 */
	exactLength?: number;
	minLength?: number;
	maxLength?: number;
	limit?: number;
}

export interface FoundWord {
	word: string;
	score: number;
	blanksUsed: number;
	/** Same length as `word`: '1' = blank-supplied tile, '0' = real tile. */
	blankMask: string;
	/** Same length as `word`: '1' = supplied by the board (pattern), '0' = supplied by the rack. */
	boardMask: string;
}

const WILDCARDS = new Set(['_', '.', '?', ' ']);

function normalizePattern(pattern: string): string {
	return pattern
		.toUpperCase()
		.split('')
		.map((ch) => (WILDCARDS.has(ch) ? '_' : ch))
		.join('');
}

function countLetters(str: string): Record<string, number> {
	const counts: Record<string, number> = {};
	for (const ch of str) counts[ch] = (counts[ch] ?? 0) + 1;
	return counts;
}

/**
 * Try to build `word` given that `boardPositions` map (position -> required letter)
 * are already supplied by the board, the rest must come from `rackCounts`.
 *
 * Returns { blankMask, boardMask } if buildable, otherwise null.
 */
function tryBuild(
	word: string,
	rackCounts: Record<string, number>,
	boardPositions: Map<number, string>
): { blankMask: string; boardMask: string } | null {
	const remaining = { ...rackCounts };
	const blankMask: string[] = new Array(word.length).fill('0');
	const boardMask: string[] = new Array(word.length).fill('0');
	let blanksLeft = remaining['?'] ?? 0;
	for (let i = 0; i < word.length; i++) {
		if (boardPositions.has(i)) {
			// Position is required to equal the board letter.
			if (boardPositions.get(i) !== word[i]) return null;
			boardMask[i] = '1';
			continue;
		}
		const ch = word[i];
		if ((remaining[ch] ?? 0) > 0) {
			remaining[ch] -= 1;
		} else if (blanksLeft > 0) {
			blanksLeft -= 1;
			remaining['?'] = blanksLeft;
			blankMask[i] = '1';
		} else {
			return null;
		}
	}
	return { blankMask: blankMask.join(''), boardMask: boardMask.join('') };
}

/**
 * Check whether `word` matches `pattern` (pattern letters must equal the word
 * at the corresponding position; '_' is a wildcard). Word length must be
 * at least pattern length — extra positions beyond the pattern are not
 * checked here (they're treated as wildcards filled from the rack).
 */
function matchesPattern(word: string, pattern: string): boolean {
	if (word.length < pattern.length) return false;
	for (let i = 0; i < pattern.length; i++) {
		if (pattern[i] !== '_' && pattern[i] !== word[i]) return false;
	}
	return true;
}

export function findWords(query: FinderQuery): FoundWord[] {
	const rack = query.rack.toUpperCase().replace(/[^A-Z?]/g, '');
	const rackCounts = countLetters(rack);

	const pattern = query.pattern ? normalizePattern(query.pattern) : '';
	const boardPositions = new Map<number, string>();
	if (pattern) {
		for (let i = 0; i < pattern.length; i++) {
			if (pattern[i] !== '_') boardPositions.set(i, pattern[i]);
		}
	}

	const rackRealCount = rack.length - (rackCounts['?'] ?? 0);
	const blankCount = rackCounts['?'] ?? 0;

	// Word length bounds.
	const patternMinLen = pattern ? pattern.length : 2;
	const maxFromRack = rackRealCount + blankCount + boardPositions.size;
	let minLen = Math.max(patternMinLen, query.minLength ?? 2);
	let maxLen = Math.min(15, query.maxLength ?? maxFromRack);
	if (query.exactLength) {
		minLen = query.exactLength;
		maxLen = query.exactLength;
	}

	const results: FoundWord[] = [];

	for (const word of getAllWords()) {
		if (word.length < minLen || word.length > maxLen) continue;
		if (pattern && !matchesPattern(word, pattern)) continue;

		// Beyond-pattern positions must be supplied by rack (incl. blanks).
		const nonBoardCount = word.length - boardPositions.size;
		if (nonBoardCount > rackRealCount + blankCount) continue;

		const built = tryBuild(word, rackCounts, boardPositions);
		if (built === null) continue;

		const blanksUsed = (built.blankMask.match(/1/g) ?? []).length;
		results.push({
			word,
			score: scoreWord(word, built.blankMask),
			blanksUsed,
			blankMask: built.blankMask,
			boardMask: built.boardMask
		});
	}

	results.sort((a, b) => {
		if (b.score !== a.score) return b.score - a.score;
		if (b.word.length !== a.word.length) return b.word.length - a.word.length;
		return a.word.localeCompare(b.word);
	});

	if (query.limit && results.length > query.limit) {
		return results.slice(0, query.limit);
	}
	return results;
}
