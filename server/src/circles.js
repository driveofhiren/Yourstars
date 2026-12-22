const { AstroTime, EclipticGeoMoon, e_tilt } = require('astronomy-engine')

// Same order and names as the web app's src/astro/bodies.js.
const BODIES = ['Ascendant', 'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu']
const SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces']

const slugOf = (id) => (id === 'Ascendant' ? 'rising' : id.toLowerCase())
const ordered = (ids) => BODIES.filter((id) => ids.includes(id))

const circleSlug = ({ bodies, sign }) => `${ordered(bodies).map(slugOf).join('-')}-in-${SIGNS[sign - 1]}`

function parseCircle(slug) {
	const match = /^([a-z-]+)-in-([a-z]+)$/.exec(slug || '')
	if (!match) return null
	const parts = match[1].split('-')
	const bodies = BODIES.filter((id) => parts.includes(slugOf(id)))
	const sign = SIGNS.indexOf(match[2]) + 1
	return sign && bodies.length === parts.length ? { bodies, sign } : null
}

/** A person's signs, from either version of the data. */
function signsOf(chart) {
	if (chart.placements) return chart.placements
	const old = chart.astrologyData?.[1]
	if (!old) return {}
	return Object.fromEntries(BODIES.filter((id) => old[id]).map((id) => [id, old[id].current_sign]))
}

/** Mongo filter for people whose chart holds a circle. */
const peopleIn = ({ bodies, sign }) => ({
	$or: [
		Object.fromEntries(bodies.map((id) => [`placements.${id}`, sign])),
		{ placements: { $exists: false }, ...Object.fromEntries(bodies.map((id) => [`astrologyData.1.${id}.current_sign`, sign])) },
	],
})

const holds = (chart, { bodies, sign }) => {
	const signs = signsOf(chart)
	return bodies.every((id) => signs[id] === sign)
}

/** The sidereal sign the Moon is in. Matches the web app's ephemeris.js. */
function moonSign(date = new Date()) {
	const time = new AstroTime(date)
	const t = time.tt / 36525
	const ayanamsa = 23.857092 + (5028.796195 * t + 1.1054348 * t * t) / 3600
	const lon = EclipticGeoMoon(time).lon - e_tilt(time).dpsi / 3600 - ayanamsa
	return Math.floor((((lon % 360) + 360) % 360) / 30) + 1
}

// While the Moon passes through a sign, that Moon circle is open to everyone.
const isOpenTonight = ({ bodies, sign }) => bodies.length === 1 && bodies[0] === 'Moon' && sign === moonSign()

module.exports = { BODIES, circleSlug, holds, isOpenTonight, moonSign, parseCircle, peopleIn, signsOf }
