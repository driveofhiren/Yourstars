import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { chartOf, instantOf, moonSign, nextMoonSign, positions, skyLight } from '../src/astro/ephemeris'
import { circleSlug, circleTitle, circlesOf, houseOf, parseCircle } from '../src/astro/circles'
import { compare, decodeSky, encodeSky } from '../src/astro/match'
import { oneIn, rarerThanPairs, rarityText, sampleSize } from '../src/astro/rarity'
import { parseCities, searchCities } from '../src/astro/place'
import { READINGS } from '../src/astro/readings'
import { BODY_IDS } from '../src/astro/bodies'
import { isApart, lineCrosses, onTrueSide, placeBodies } from '../src/components/skyLayout'

const file = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')
const SURAT = { name: 'Surat, Gujarat, India', lat: 21.2, lng: 72.83, zone: 'Asia/Kolkata' }
const birth = { year: 1996, month: 3, day: 14, time: '06:20', place: SURAT }

describe('positions', () => {
	// Reference values from Swiss Ephemeris 2.10, Lahiri ayanamsa, mean node.
	test('match Swiss Ephemeris', () => {
		const got = positions(new Date('1996-03-14T00:50:00Z'), SURAT)
		const want = { Ascendant: 319.607, Sun: 329.922, Moon: 257.31, Mars: 327.906, Mercury: 317.173, Jupiter: 259.953, Venus: 14.954, Saturn: 333.201, Rahu: 174.765 }
		for (const [id, lon] of Object.entries(want)) expect(got[id], id).toBeCloseTo(lon, 1)
	})

	test('the next Moon sign starts when the Moon gets there', () => {
		const from = new Date('2026-12-22T12:00:00Z')
		const next = nextMoonSign(from)
		expect(moonSign(new Date(next.getTime() - 60000))).toBe(moonSign(from))
		expect(moonSign(next)).toBe((moonSign(from) % 12) + 1)
	})

	test('light follows the sun', () => {
		const at = (time) => skyLight(new Date(`2026-03-20T${time}Z`), { lat: 0, lng: 0 })
		expect(['05:50', '12:00', '18:20', '23:00'].map((t) => at(`${t}:00`))).toEqual(['dawn', 'day', 'dusk', 'night'])
	})
})

describe('birth time to instant', () => {
	const at = (parts, zone) => instantOf(parts, zone).toISOString()
	test('uses the clock rules of that year', () => {
		// The first version used today's winter offset, which put summer births an hour out.
		expect(at({ year: 1990, month: 7, day: 1, hour: 12, minute: 0 }, 'Europe/London')).toBe('1990-07-01T11:00:00.000Z')
		expect(at({ year: 1990, month: 1, day: 1, hour: 12, minute: 0 }, 'Europe/London')).toBe('1990-01-01T12:00:00.000Z')
		expect(at({ year: 1943, month: 6, day: 1, hour: 12, minute: 0 }, 'Asia/Kolkata')).toBe('1943-06-01T05:30:00.000Z')
	})
	test('accepts the fixed offsets older charts were saved with', () => {
		expect(at({ year: 2000, month: 1, day: 1, hour: 5, minute: 30 }, 5.5)).toBe('2000-01-01T00:00:00.000Z')
	})
})

describe('charts and circles', () => {
	const chart = chartOf(birth)

	test('midnight and on-the-hour births are valid', () => {
		// The first version rejected 0 as "missing".
		expect(chartOf({ ...birth, time: '00:00' }).signs.Ascendant).toBeGreaterThan(0)
	})

	test('no birth time means no rising sign and no guesses', () => {
		const unknown = chartOf({ ...birth, time: null })
		expect(unknown.signs.Ascendant).toBeUndefined()
		expect(unknown.unsure).toEqual(['Sun'])
		expect(circlesOf(unknown).some((c) => c.bodies.includes('Sun'))).toBe(false)
	})

	test('every circle has an address that leads back to it', () => {
		for (const c of circlesOf(chart)) expect(parseCircle(c.slug)).toEqual({ bodies: c.bodies, sign: c.sign })
		expect(parseCircle('sun-sun-in-leo')).toBeNull()
		expect(parseCircle('sun-in-narnia')).toBeNull()
		expect(parseCircle(undefined)).toBeNull()
	})

	test('names', () => {
		expect(circleTitle({ bodies: ['Ascendant'], sign: 8 })).toBe('Scorpio rising')
		expect(circleSlug({ bodies: ['Venus', 'Mars'], sign: 5 })).toBe('mars-venus-in-leo')
		expect(houseOf(1, 12)).toBe(2)
	})

	test('there is a reading for every body in every sign', () => {
		expect(Object.keys(READINGS).sort()).toEqual([...BODY_IDS].sort())
		for (const lines of Object.values(READINGS)) expect(new Set(lines).size).toBe(12)
	})
})

describe('sky links', () => {
	const chart = chartOf(birth)
	test('survive the round trip and carry signs only', () => {
		const code = encodeSky(chart)
		expect(code).toMatch(/^[a-l]{10}$/)
		expect(decodeSky(code).signs).toEqual(chart.signs)
	})
	test('reject anything else', () => {
		for (const bad of ['', 'abc', 'xxxxxxxxxx', 'zzzzzzzzzz', '<script>aa']) expect(decodeSky(bad)).toBeNull()
	})
	test('count Rahu and Ketu once', () => {
		expect(compare(chart, decodeSky(encodeSky(chart))).shared).toHaveLength(9)
	})
})

describe('rarity', () => {
	const sample = file('../src/astro/sky-sample.txt')
	test('is counted from the sample', () => {
		expect(sampleSize(sample)).toBe(10000)
		expect(oneIn(sample, { bodies: ['Moon'], sign: 4 })).toBeGreaterThan(9)
		expect(oneIn(sample, { bodies: ['Moon'], sign: 4 })).toBeLessThan(16)
		// Always opposite, so never together.
		expect(oneIn(sample, { bodies: ['Rahu', 'Ketu'], sign: 4 })).toBeNull()
		expect(rarityText(null)).toBe('fewer than 1 in 2,500 people')
		expect(rarityText(163)).toBe('about 1 in 160 people')
	})
	test('sharing more is rarer', () => {
		const share = (n) => rarerThanPairs(sample, BODY_IDS.slice(0, 9), n)
		expect(share(0)).toBe(0)
		expect(share(2)).toBeGreaterThan(share(1))
		expect(share(4)).toBeGreaterThan(0.95)
	})
})

describe('places', () => {
	const cities = parseCities(file('../public/data/cities.txt'))
	const first = (q) => searchCities(cities, q)[0]?.name
	test('finds towns by name, old name and region', () => {
		expect(first('surat')).toBe('Surat, Gujarat, India')
		expect(first('bombay')).toBe('Mumbai, Maharashtra, India')
		expect(first('Sao Paulo')).toBe('São Paulo, Brazil')
		expect(first('london, ontario')).toBe('London, Ontario, Canada')
		expect(searchCities(cities, 'a')).toEqual([])
	})
	test('every place has a time zone the browser knows', () => {
		const zones = new Set(cities.map((c) => c.zone))
		for (const timeZone of zones) expect(() => new Intl.DateTimeFormat('en', { timeZone })).not.toThrow()
	})
})

describe('drawing the wheel', () => {
	test('planets stay on their side of the horizon, never overlap, and lines rarely cross them', () => {
		let struck = 0
		for (let i = 0; i < 400; i++) {
			const degrees = positions(new Date(Date.UTC(1950, 0, 1) + i * 54.37 * 86400000), SURAT)
			const spots = placeBodies(degrees, degrees.Ascendant, false, true)
			spots.forEach((s, n) => expect(isApart(s, spots.slice(0, n)), `sky ${i} ${s.id}`).toBe(true))
			const half = placeBodies(degrees, degrees.Ascendant, true, true)
			for (const s of [...spots, ...half]) expect(onTrueSide(s), `sky ${i} ${s.id}`).toBe(true)
			if (spots.some((a) => spots.some((b) => a !== b && lineCrosses(a, b)))) struck++
		}
		expect(struck / 400).toBeLessThan(0.05)
	})
})
