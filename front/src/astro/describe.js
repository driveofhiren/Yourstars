// Sentences about a chart. Facts first, meaning second.
import { BODIES, BODY, HOUSES, NAKSHATRAS } from './bodies'
import { houseOf } from './circles'
import { norm } from './ephemeris'
import { READINGS } from './readings'
import { listOf, plural } from '../lib/words'

export const LIGHT_LINE = {
	dawn: 'arrived at dawn',
	day: 'arrived in daylight',
	dusk: 'arrived at dusk',
	night: 'arrived at night',
}

export const isUp = (degrees, id) => norm(degrees[id] - degrees.Ascendant) > 180

const MOON_PHASES = [
	'new', 'a thin crescent, growing', 'half lit and growing', 'nearly full',
	'full', 'just past full', 'half lit and shrinking', 'a thin crescent, shrinking',
]
export const phaseName = (phase) => MOON_PHASES[Math.round(phase / 45) % 8]

export const nakshatra = (moon) => NAKSHATRAS[Math.floor(norm(moon) / (360 / 27))]

export function skyLine({ degrees, moonPhase, timeKnown }) {
	const moon = `The Moon was ${phaseName(moonPhase)}`
	if (!timeKnown) return `${moon} that day.`
	const up = BODIES.filter((b) => b.id !== 'Ascendant' && isUp(degrees, b.id)).map((b) => b.label)
	const above =
		up.length === 0 ? 'Every planet was below the horizon' : up.length <= 3 ? `${listOf(up)} ${up.length === 1 ? 'was' : 'were'} above the horizon` : `${plural(up.length, 'planet')} were above the horizon`
	return `${above}. ${moon}.`
}

const upper = (s) => s.charAt(0).toUpperCase() + s.slice(1)

export const placementLine = (id, sign) => `${upper(BODY[id].about)}: ${READINGS[id][sign - 1]}.`

/** Short facts joined into one line. */
export const facts = (...parts) => upper(parts.filter(Boolean).join(' · '))

export const houseLine = (id, { signs }) =>
	signs.Ascendant && id !== 'Ascendant' ? `house of ${HOUSES[houseOf(signs[id], signs.Ascendant) - 1]}` : null
