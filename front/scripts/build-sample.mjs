// Rebuilds src/astro/sky-sample.txt: nine base-13 digits per birth, no separators.
import { readFileSync, writeFileSync } from 'node:fs'
import { positions, signOf } from '../src/astro/ephemeris.js'

const COLUMNS = ['Ascendant', 'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu']
const BIRTHS = 10000

let seed = 20261222
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647

// The city list is ordered by population, which falls off roughly as 1 / rank.
const cities = readFileSync(new URL('../public/data/cities.txt', import.meta.url), 'utf8')
	.split('\n').slice(1).map((l) => l.split('|')).map((c) => ({ lat: Number(c[3]), lng: Number(c[4]) }))
const pick = () => cities[Math.min(cities.length - 1, Math.floor(cities.length ** random()) - 1)]

const from = Date.UTC(1950, 0, 1)
const to = Date.UTC(2011, 0, 1)
let out = ''
for (let i = 0; i < BIRTHS; i++) {
	const p = positions(new Date(from + random() * (to - from)), pick())
	out += COLUMNS.map((id) => signOf(p[id]).toString(13)).join('')
}
writeFileSync(new URL('../src/astro/sky-sample.txt', import.meta.url), out)
console.log(BIRTHS, 'births')
