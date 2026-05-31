// Letter values for standard English Scrabble.
export const LETTER_VALUES: Record<string, number> = {
	A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1,
	J: 8, K: 5, L: 1, M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1,
	S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10
};

// Standard distribution of tiles in a Scrabble set (incl. 2 blanks).
export const TILE_DISTRIBUTION: Record<string, number> = {
	A: 9, B: 2, C: 2, D: 4, E: 12, F: 2, G: 3, H: 2, I: 9,
	J: 1, K: 1, L: 4, M: 2, N: 6, O: 8, P: 2, Q: 1, R: 6,
	S: 4, T: 6, U: 4, V: 2, W: 2, X: 1, Y: 2, Z: 1,
	'?': 2
};

/**
 * Score a single word with no board bonuses. `blankMask` is a string of '0'
 * and '1' the same length as the word — '1' marks positions originally
 * supplied by a blank tile (zero points).
 */
export function scoreWord(word: string, blankMask?: string): number {
	let total = 0;
	for (let i = 0; i < word.length; i++) {
		if (blankMask && blankMask[i] === '1') continue;
		total += LETTER_VALUES[word[i].toUpperCase()] ?? 0;
	}
	return total;
}

export type Premium = '' | 'DL' | 'TL' | 'DW' | 'TW' | '★';

const TW: [number, number][] = [
	[0, 0], [0, 7], [0, 14],
	[7, 0], [7, 14],
	[14, 0], [14, 7], [14, 14]
];
const DW: [number, number][] = [
	[1, 1], [2, 2], [3, 3], [4, 4],
	[1, 13], [2, 12], [3, 11], [4, 10],
	[13, 1], [12, 2], [11, 3], [10, 4],
	[13, 13], [12, 12], [11, 11], [10, 10]
];
const TL: [number, number][] = [
	[1, 5], [1, 9],
	[5, 1], [5, 5], [5, 9], [5, 13],
	[9, 1], [9, 5], [9, 9], [9, 13],
	[13, 5], [13, 9]
];
const DL: [number, number][] = [
	[0, 3], [0, 11],
	[2, 6], [2, 8],
	[3, 0], [3, 7], [3, 14],
	[6, 2], [6, 6], [6, 8], [6, 12],
	[7, 3], [7, 11],
	[8, 2], [8, 6], [8, 8], [8, 12],
	[11, 0], [11, 7], [11, 14],
	[12, 6], [12, 8],
	[14, 3], [14, 11]
];

export const BOARD_PREMIUMS: Premium[][] = (() => {
	const grid: Premium[][] = Array.from({ length: 15 }, () => Array<Premium>(15).fill(''));
	for (const [r, c] of TW) grid[r][c] = 'TW';
	for (const [r, c] of DW) grid[r][c] = 'DW';
	for (const [r, c] of TL) grid[r][c] = 'TL';
	for (const [r, c] of DL) grid[r][c] = 'DL';
	grid[7][7] = '★';
	return grid;
})();

export function premiumLabel(p: Premium): string {
	switch (p) {
		case 'TW': return 'TW';
		case 'DW': return 'DW';
		case 'TL': return 'TL';
		case 'DL': return 'DL';
		case '★': return '★';
		default: return '';
	}
}

export function premiumClass(p: Premium): string {
	switch (p) {
		case 'TW': return 'bg-rose-600 text-white';
		case 'DW': return 'bg-rose-300 text-rose-900';
		case 'TL': return 'bg-sky-600 text-white';
		case 'DL': return 'bg-sky-300 text-sky-900';
		case '★': return 'bg-rose-400 text-white';
		default: return 'bg-amber-100/80 text-amber-900';
	}
}
