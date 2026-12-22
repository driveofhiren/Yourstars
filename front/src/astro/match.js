// A sky link carries a first name and one letter per sign. No birth date, time or place.
import { BODY_IDS } from './bodies'

const LETTERS = 'abcdefghijkl'

export function encodeSky({ signs, unsure = [] }) {
	return BODY_IDS.map((id) => (signs[id] && !unsure.includes(id) ? LETTERS[signs[id] - 1] : 'x')).join('')
}

export function decodeSky(code = '') {
	if (!/^[a-lx]{10}$/.test(code) || /^x+$/.test(code)) return null
	const signs = {}
	BODY_IDS.forEach((id, i) => {
		if (code[i] !== 'x') signs[id] = LETTERS.indexOf(code[i]) + 1
	})
	return { signs, unsure: [] }
}

/** Ketu is left out: it sits opposite Rahu for everyone, so counting both would count one match twice. */
export function compare(a, b) {
	const known = BODY_IDS.filter(
		(id) =>
			id !== 'Ketu' && a.signs[id] && b.signs[id] && !a.unsure.includes(id) && !b.unsure.includes(id),
	)
	return { known, shared: known.filter((id) => a.signs[id] === b.signs[id]) }
}
