// Rarity comes from counting, not from folklore: sky-sample.txt holds the signs of
// 10,000 births at random moments from 1950 to 2010, in cities weighted by population.
// Rebuild it with `node scripts/build-sample.mjs`.
import { BODY_IDS } from './bodies'

const COLUMNS = BODY_IDS.slice(0, 9)
const SIZE = COLUMNS.length
let sample

export async function loadSample() {
	if (!sample) {
		const { default: url } = await import('./sky-sample.txt?url')
		sample = fetch(url).then((r) => {
			if (!r.ok) throw new Error('Sample not available')
			return r.text()
		})
		sample.catch(() => (sample = undefined))
	}
	return sample
}

// Ketu always sits opposite Rahu, so it is not stored.
const read = (text, row, id) =>
	id === 'Ketu'
		? ((parseInt(text[row * SIZE + 8], 13) + 5) % 12) + 1
		: parseInt(text[row * SIZE + COLUMNS.indexOf(id)], 13)

export const sampleSize = (text) => text.length / SIZE

/** One in how many people have this circle. Null when it is too rare for the sample to say. */
export function oneIn(text, { bodies, sign }) {
	const rows = sampleSize(text)
	let hits = 0
	for (let r = 0; r < rows; r++) if (bodies.every((id) => read(text, r, id) === sign)) hits++
	return hits < 4 ? null : Math.round(rows / hits)
}

export function rarityText(n) {
	if (n === null) return 'fewer than 1 in 2,500 people'
	const rounded = n < 20 ? n : n < 100 ? Math.round(n / 5) * 5 : n < 1000 ? Math.round(n / 10) * 10 : Math.round(n / 100) * 100
	return `about 1 in ${rounded.toLocaleString('en')} people`
}

/** Share of random pairs who have fewer placements in common than this. */
export function rarerThanPairs(text, ids, shared) {
	const rows = sampleSize(text)
	let below = 0
	let pairs = 0
	for (let r = 0; r + 1 < rows; r += 2) {
		let same = 0
		for (const id of ids) if (read(text, r, id) === read(text, r + 1, id)) same++
		if (same < shared) below++
		pairs++
	}
	return below / pairs
}
