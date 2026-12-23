// The ten chart points YourStars matches people on, in the order they are always listed.
// `id` is the name stored in the database, so it must not change.
export const BODIES = [
	{ id: 'Ascendant', slug: 'rising', label: 'Rising', about: 'how you meet the world' },
	{ id: 'Sun', slug: 'sun', label: 'Sun', about: 'what you stand for' },
	{ id: 'Moon', slug: 'moon', label: 'Moon', about: 'how you feel and settle' },
	{ id: 'Mars', slug: 'mars', label: 'Mars', about: 'how you fight' },
	{ id: 'Mercury', slug: 'mercury', label: 'Mercury', about: 'how you think and talk' },
	{ id: 'Jupiter', slug: 'jupiter', label: 'Jupiter', about: 'what you trust' },
	{ id: 'Venus', slug: 'venus', label: 'Venus', about: 'how you love' },
	{ id: 'Saturn', slug: 'saturn', label: 'Saturn', about: 'what you work hardest at' },
	{ id: 'Rahu', slug: 'rahu', label: 'Rahu', about: 'what you hunger for' },
	{ id: 'Ketu', slug: 'ketu', label: 'Ketu', about: 'what you have already let go of' },
]

export const BODY = Object.fromEntries(BODIES.map((b) => [b.id, b]))
export const BODY_BY_SLUG = Object.fromEntries(BODIES.map((b) => [b.slug, b]))
export const BODY_IDS = BODIES.map((b) => b.id)

// Signs are numbered 1 to 12, as in the database.
export const SIGNS = [
	{ name: 'Aries', rashi: 'Mesha' },
	{ name: 'Taurus', rashi: 'Vrishabha' },
	{ name: 'Gemini', rashi: 'Mithuna' },
	{ name: 'Cancer', rashi: 'Karka' },
	{ name: 'Leo', rashi: 'Simha' },
	{ name: 'Virgo', rashi: 'Kanya' },
	{ name: 'Libra', rashi: 'Tula' },
	{ name: 'Scorpio', rashi: 'Vrishchika' },
	{ name: 'Sagittarius', rashi: 'Dhanu' },
	{ name: 'Capricorn', rashi: 'Makara' },
	{ name: 'Aquarius', rashi: 'Kumbha' },
	{ name: 'Pisces', rashi: 'Meena' },
]

export const signName = (n) => SIGNS[n - 1].name

export const HOUSES = [
	'yourself',
	'money and voice',
	'siblings and nerve',
	'home and mother',
	'play and creation',
	'work and health',
	'partnership',
	'change and secrets',
	'luck and teachers',
	'career and name',
	'friends and gains',
	'rest and distance',
]

export const NAKSHATRAS = [
	'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu',
	'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta',
	'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha',
	'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada',
	'Uttara Bhadrapada', 'Revati',
]
