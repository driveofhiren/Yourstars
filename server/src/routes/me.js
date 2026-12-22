const { Router } = require('express')
const { Chart } = require('../models')
const { BODIES, signsOf } = require('../circles')
const { HttpError } = require('../errors')
const { text } = require('../helpers')

const router = Router()
const pad = (n) => String(n).padStart(2, '0')

function toProfile(chart) {
	const birth = chart.birth || {
		year: chart.year,
		month: chart.month,
		day: chart.date,
		time: `${pad(chart.hours)}:${pad(chart.minutes)}`,
		// The first version stored a fixed offset and no place name.
		place: { name: '', lat: chart.latitude, lng: chart.longitude, offset: chart.timezone },
	}
	return { name: chart.name, visible: chart.visible !== false, birth, signs: signsOf(chart) }
}

const whole = (n, min, max) => Number.isInteger(n) && n >= min && n <= max
const within = (n, limit) => typeof n === 'number' && Math.abs(n) <= limit

function readBirth(birth) {
	const { year, month, day, time = null, place } = birth || {}
	const real = new Date(Date.UTC(year, month - 1, day))
	const okDate =
		whole(year, 1900, new Date().getUTCFullYear()) && whole(month, 1, 12) && whole(day, 1, 31) && real.getUTCDate() === day
	if (!okDate) throw new HttpError(400, 'That birth date does not exist')
	if (time !== null && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new HttpError(400, 'That birth time does not look right')
	if (!place || !within(place.lat, 90) || !within(place.lng, 180)) throw new HttpError(400, 'Choose a birthplace from the list')
	return {
		year,
		month,
		day,
		time,
		place: {
			name: text(place.name, { max: 120, label: 'The birthplace' }),
			lat: place.lat,
			lng: place.lng,
			zone: text(place.zone, { max: 60, label: 'The time zone' }),
		},
	}
}

function readPlacements(placements) {
	const out = {}
	for (const id of BODIES) if (whole(placements?.[id], 1, 12)) out[id] = placements[id]
	if (!out.Sun && !out.Moon) throw new HttpError(400, 'The chart is missing')
	return out
}

router.get('/', async (req, res) => {
	const chart = await Chart.findOne({ id: req.uid }).lean()
	res.json({ profile: chart ? toProfile(chart) : null })
})

router.put('/', async (req, res) => {
	const { name, visible, birth, placements } = req.body || {}
	const chart = await Chart.findOneAndUpdate(
		{ id: req.uid },
		{
			$set: {
				name: text(name, { max: 40, label: 'Your name' }),
				visible: visible !== false,
				birth: readBirth(birth),
				placements: readPlacements(placements),
			},
			$unset: Object.fromEntries(
				['year', 'month', 'date', 'hours', 'minutes', 'latitude', 'longitude', 'timezone', 'astrologyData'].map((k) => [k, 1]),
			),
		},
		{ upsert: true, new: true },
	).lean()
	res.json({ profile: toProfile(chart) })
})

// For settings that do not touch the chart, so people from the first version can use them too.
router.patch('/', async (req, res) => {
	const set = {}
	if (typeof req.body?.visible === 'boolean') set.visible = req.body.visible
	if (req.body?.name !== undefined) set.name = text(req.body.name, { max: 40, label: 'Your name' })
	const chart = await Chart.findOneAndUpdate({ id: req.uid }, { $set: set }, { new: true }).lean()
	if (!chart) throw new HttpError(404, 'Save your chart first')
	res.json({ profile: toProfile(chart) })
})

// Removes name, birth details and chart. Messages stay, signed "Former member".
router.delete('/', async (req, res) => {
	await Chart.deleteMany({ id: req.uid })
	res.status(204).end()
})

module.exports = router
