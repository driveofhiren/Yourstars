// Rebuilds public/data/cities.txt, the offline birthplace list (towns of 15,000 people or more).
// The source packages are large, so they are not project dependencies. To run:
//   npm i --no-save all-the-cities cities.json @photostructure/tz-lookup
//   node scripts/build-cities.mjs
// City data: GeoNames (geonames.org), CC BY 4.0.
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'

const require = createRequire(process.env.DATA_MODULES ? process.env.DATA_MODULES + '/' : import.meta.url)
const cities = require('all-the-cities')
const admin1 = require('cities.json/admin1.json')
const zoneAt = require('@photostructure/tz-lookup')

// Older or anglicised names people still have on their birth certificate.
const ALIASES = {
	'IN:Mumbai': 'Bombay', 'IN:Bengaluru': 'Bangalore', 'IN:Kolkata': 'Calcutta', 'IN:Chennai': 'Madras',
	'IN:Vadodara': 'Baroda', 'IN:Pune': 'Poona', 'IN:Thiruvananthapuram': 'Trivandrum', 'IN:Kochi': 'Cochin',
	'IN:Kozhikode': 'Calicut', 'IN:Varanasi': 'Benares Banaras', 'IN:Prayagraj': 'Allahabad', 'IN:Mysuru': 'Mysore',
	'IN:Mangaluru': 'Mangalore', 'IN:Visakhapatnam': 'Vizag', 'IN:Gurugram': 'Gurgaon', 'IN:Puducherry': 'Pondicherry',
	'IN:Shimla': 'Simla', 'IN:Kanpur': 'Cawnpore', 'IN:Tiruchirappalli': 'Trichy', 'IN:Bharuch': 'Broach',
	'VN:Ho Chi Minh City': 'Saigon', 'MM:Yangon': 'Rangoon', 'RU:Saint Petersburg': 'Leningrad',
	'UA:Kyiv': 'Kiev', 'CN:Beijing': 'Peking', 'CN:Guangzhou': 'Canton', 'BD:Dhaka': 'Dacca',
}

// Drop scholarly transliteration marks (Sūrat becomes Surat) but keep everyday accents (São Paulo).
const plain = (s) => s.normalize('NFD').replace(/[\u0304\u0323\u0331\u02bb\u02bc]/g, '').normalize('NFC').replace(/[|\t\n]/g, ' ').trim()

const regions = new Map(admin1.map((a) => [a.code, plain(a.name)]))
const zones = []
const zoneIndex = (z) => {
	const i = zones.indexOf(z)
	return i < 0 ? zones.push(z) - 1 : i
}

const rows = cities
	.filter((c) => c.population >= 15000 && c.featureCode !== 'PPLX')
	.sort((a, b) => b.population - a.population)
	.map((c) => {
		const [lng, lat] = c.loc.coordinates
		const name = plain(c.name)
		const region = regions.get(`${c.country}.${c.adminCode}`) || ''
		return [
			name,
			region === name ? '' : region,
			c.country,
			lat.toFixed(2),
			lng.toFixed(2),
			zoneIndex(zoneAt(lat, lng)),
			ALIASES[`${c.country}:${name}`] || '',
		].join('|').replace(/\|+$/, '')
	})

writeFileSync(new URL('../public/data/cities.txt', import.meta.url), zones.join('|') + '\n' + rows.join('\n'))
console.log(rows.length, 'places,', zones.length, 'time zones')
