// Finding a birthplace in the offline list, and guessing roughly where a visitor is.
let cities

const bare = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function loadCities() {
	if (!cities) {
		cities = fetch('/data/cities.txt')
			.then((r) => {
				if (!r.ok) throw new Error('The list of places did not load')
				return r.text()
			})
			.then(parseCities)
		cities.catch(() => (cities = undefined))
	}
	return cities
}

export function parseCities(text) {
	const lines = text.split('\n')
	const zones = lines[0].split('|')
	const countries = new Intl.DisplayNames(['en'], { type: 'region' })
	const countryName = {}
	return lines.slice(1).map((line) => {
		const [name, region, code, lat, lng, zone, alias = ''] = line.split('|')
		const country = (countryName[code] ||= countries.of(code) || code)
		return {
			name: [name, region, country].filter(Boolean).join(', '),
			lat: Number(lat),
			lng: Number(lng),
			zone: zones[zone],
			keys: [bare(name), ...bare(alias).split(' ').filter(Boolean)],
			area: bare(`${region} ${country} ${code}`),
		}
	})
}

/** Largest places first; "surat, guj" narrows by region or country. */
export function searchCities(list, query, limit = 7) {
	const [town, ...rest] = bare(query).split(',').map((s) => s.trim())
	if (town.length < 2) return []
	const area = rest.filter(Boolean)
	const inArea = (c) => area.every((a) => c.area.includes(a))
	const exact = []
	const starts = []
	const inside = []
	for (const c of list) {
		if (!inArea(c)) continue
		if (c.keys.includes(town)) exact.push(c)
		else if (starts.length < limit && c.keys.some((k) => k.startsWith(town))) starts.push(c)
		else if (inside.length < limit && c.keys[0].includes(` ${town}`)) inside.push(c)
	}
	return [...exact, ...starts, ...inside].slice(0, limit)
}

const SOUTH = /^(Australia|Antarctica)\/|Auckland|Sao_Paulo|Buenos_Aires|Santiago|Lima|La_Paz|Montevideo|Asuncion|Johannesburg|Harare|Maputo|Lusaka|Jakarta|Antananarivo|Mauritius/

/** Good enough to draw the sky over someone's time zone without asking where they are. */
export function guessPlace() {
	const january = new Date(new Date().getFullYear(), 0, 1).getTimezoneOffset()
	const july = new Date(new Date().getFullYear(), 6, 1).getTimezoneOffset()
	const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''
	return { lat: SOUTH.test(zone) ? -28 : 28, lng: -Math.max(january, july) / 4 }
}
