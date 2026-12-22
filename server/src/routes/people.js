const { Router } = require('express')
const { Chart } = require('../models')
const { BODIES, peopleIn, signsOf } = require('../circles')
const { currentChart } = require('../helpers')

const router = Router()

// Ketu sits opposite Rahu for everyone, so counting both would count one match twice.
const MATCHED = BODIES.filter((id) => id !== 'Ketu')

// People whose charts have the most in common with yours. Names and shared placements only.
router.get('/', async (req, res) => {
	const me = await currentChart(req)
	const mine = signsOf(me)
	const any = MATCHED.filter((id) => mine[id]).flatMap((id) => peopleIn({ bodies: [id], sign: mine[id] }).$or)
	const others = await Chart.find({ _id: { $ne: me._id }, visible: { $ne: false }, $or: any })
		.select('name placements astrologyData')
		.limit(1000)
		.lean()

	const people = others
		.map((chart) => {
			const signs = signsOf(chart)
			return { name: chart.name, shared: MATCHED.filter((id) => mine[id] && mine[id] === signs[id]) }
		})
		.sort((a, b) => b.shared.length - a.shared.length)
		.slice(0, 24)
	res.json({ people })
})

module.exports = router
