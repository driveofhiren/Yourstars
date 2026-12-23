// Sidereal (Lahiri) positions, worked out in the browser. No API, no key, nothing sent anywhere.
import {
	AstroTime,
	Body,
	Ecliptic,
	EclipticGeoMoon,
	Equator,
	GeoVector,
	Horizon,
	MoonPhase,
	Observer,
	SiderealTime,
	SunPosition,
	e_tilt,
} from 'astronomy-engine'

const RAD = Math.PI / 180
const DAY = 86400000
export const norm = (deg) => ((deg % 360) + 360) % 360
export const signOf = (lon) => Math.floor(norm(lon) / 30) + 1

const PLANETS = {
	Mars: Body.Mars,
	Mercury: Body.Mercury,
	Jupiter: Body.Jupiter,
	Venus: Body.Venus,
	Saturn: Body.Saturn,
}

// Lahiri ayanamsa: its value at J2000 plus general precession (IAU 2006).
function ayanamsa(time) {
	const t = time.tt / 36525
	return 23.857092 + (5028.796195 * t + 1.1054348 * t * t) / 3600
}

// Mean lunar node, the convention most panchangs print.
function rahu(time) {
	const t = time.tt / 36525
	return norm(125.0445479 - 1934.1362891 * t + 0.0020754 * t * t)
}

function tropical(id, time) {
	if (id === 'Sun') return SunPosition(time).elon
	if (id === 'Moon') return EclipticGeoMoon(time).lon
	return Ecliptic(GeoVector(PLANETS[id], time, true)).elon
}

function longitude(id, time) {
	if (id === 'Rahu') return norm(rahu(time) - ayanamsa(time))
	if (id === 'Ketu') return norm(rahu(time) + 180 - ayanamsa(time))
	const nutation = e_tilt(time).dpsi / 3600
	return norm(tropical(id, time) - nutation - ayanamsa(time))
}

function ascendant(time, lat, lng) {
	const tilt = e_tilt(time)
	const ramc = (SiderealTime(time) * 15 + lng) * RAD
	const obl = tilt.tobl * RAD
	const y = Math.cos(ramc)
	const x = -(Math.sin(ramc) * Math.cos(obl) + Math.tan(lat * RAD) * Math.sin(obl))
	return norm(Math.atan2(y, x) / RAD - tilt.dpsi / 3600 - ayanamsa(time))
}

const MOVING = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu']

/** Longitudes of every body at a moment. Adds the Ascendant when a place is given. */
export function positions(date, place) {
	const time = new AstroTime(date)
	const out = {}
	if (place) out.Ascendant = ascendant(time, place.lat, place.lng)
	for (const id of MOVING) out[id] = longitude(id, time)
	return out
}

export const moonSign = (date) => signOf(longitude('Moon', new AstroTime(date)))

/** When the Moon next changes sign, to the minute. */
export function nextMoonSign(from) {
	const start = moonSign(from)
	let lo = from.getTime()
	let hi = lo
	while (moonSign(new Date(hi)) === start) {
		lo = hi
		hi += DAY / 6
	}
	while (hi - lo > 30000) {
		const mid = (lo + hi) / 2
		if (moonSign(new Date(mid)) === start) lo = mid
		else hi = mid
	}
	return new Date(hi)
}

function isRetrograde(id, date) {
	if (id === 'Rahu' || id === 'Ketu' || !PLANETS[id]) return false
	const before = longitude(id, new AstroTime(new Date(date.getTime() - DAY / 4)))
	const after = longitude(id, new AstroTime(new Date(date.getTime() + DAY / 4)))
	return norm(after - before) > 180
}

export function sunAltitude(date, place) {
	const time = new AstroTime(date)
	const observer = new Observer(place.lat, place.lng, 0)
	const eq = Equator(Body.Sun, time, observer, true, true)
	return Horizon(time, observer, eq.ra, eq.dec, 'normal').altitude
}

/** Which of the four skies the app wears: the light outside at that moment. */
export function skyLight(date, place) {
	const now = sunAltitude(date, place)
	if (now > 8) return 'day'
	if (now < -12) return 'night'
	return sunAltitude(new Date(date.getTime() + 600000), place) > now ? 'dawn' : 'dusk'
}

// Minutes east of UTC in `zone` at an instant, including historical rules.
function zoneOffset(instant, zone) {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone: zone,
		hourCycle: 'h23',
		year: 'numeric',
		month: 'numeric',
		day: 'numeric',
		hour: 'numeric',
		minute: 'numeric',
		second: 'numeric',
	}).formatToParts(instant)
	const p = Object.fromEntries(parts.map((x) => [x.type, Number(x.value)]))
	return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(instant.getTime() / 1000) * 1000
}

/** The instant a wall clock in `zone` showed this time, on that date. */
export function instantOf({ year, month, day, hour, minute }, zone) {
	const wall = Date.UTC(year, month - 1, day, hour, minute)
	// Charts from the first version saved hours from UTC instead of a zone name.
	if (typeof zone === 'number') return new Date(wall - zone * 3600000)
	let utc = wall - zoneOffset(new Date(wall), zone)
	utc = wall - zoneOffset(new Date(utc), zone)
	return new Date(utc)
}

/** The sky at an instant and place, without birth details. */
export function chartAt(date, place) {
	const degrees = positions(date, place)
	const signs = Object.fromEntries(Object.entries(degrees).map(([id, lon]) => [id, signOf(lon)]))
	return { degrees, signs, unsure: [], moonPhase: MoonPhase(new AstroTime(date)), timeKnown: true }
}

/**
 * A full chart from birth details.
 * Without a birth time there is no Ascendant, and any body that changed sign
 * that day is listed in `unsure` instead of being guessed.
 */
export function chartOf(birth) {
	const { place, time } = birth
	const [hour, minute] = time ? time.split(':').map(Number) : [12, 0]
	const wall = { year: birth.year, month: birth.month, day: birth.day }
	const zone = place.zone ?? place.offset
	const instant = instantOf({ ...wall, hour, minute }, zone)
	const degrees = positions(instant, time ? place : null)
	const signs = {}
	for (const [id, lon] of Object.entries(degrees)) signs[id] = signOf(lon)

	const unsure = []
	if (!time) {
		const start = positions(instantOf({ ...wall, hour: 0, minute: 0 }, zone))
		const end = positions(instantOf({ ...wall, hour: 23, minute: 59 }, zone))
		for (const id of MOVING) if (signOf(start[id]) !== signOf(end[id])) unsure.push(id)
	}

	return {
		instant: instant.toISOString(),
		degrees,
		signs,
		unsure,
		retro: Object.keys(PLANETS).filter((id) => isRetrograde(id, instant)),
		moonPhase: MoonPhase(new AstroTime(instant)),
		light: time ? skyLight(instant, place) : 'night',
		timeKnown: Boolean(time),
	}
}
