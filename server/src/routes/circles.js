const { Router } = require('express')
const { Chart, Chatroom, Discussion, Message } = require('../models')
const { circleSlug, isOpenTonight, parseCircle, peopleIn } = require('../circles')
const { HttpError } = require('../errors')
const { canPost, currentChart, requireAccess, slowDown, summarise, text } = require('../helpers')

const router = Router()
const TYPES = ['General', 'Question', 'Debate']

// Exactly these bodies, whatever order they were saved in.
const roomFilter = ({ bodies, sign }) => ({ sign, planets: { $size: bodies.length, $all: bodies } })

router.param('slug', (req, res, next, slug) => {
	req.circle = parseCircle(slug)
	next(req.circle ? undefined : new HttpError(404, 'There is no such circle'))
})

// Numbers for a list of circles: /circles?slugs=moon-in-scorpio,mars-venus-in-leo
router.get('/', async (req, res) => {
	const slugs = String(req.query.slugs || '').split(',').slice(0, 24)
	const circles = [...new Set(slugs)].map(parseCircle).filter(Boolean)
	if (!circles.length) return res.json({ circles: [] })

	const [people, rooms] = await Promise.all([
		Promise.all(circles.map((c) => Chart.countDocuments(peopleIn(c)))),
		Chatroom.find({ $or: circles.map(roomFilter) }).select('planets sign').lean(),
	])
	const discussions = await Discussion.find({ chatroomId: { $in: rooms.map((r) => r._id) } }).select('chatroomId').lean()
	const roomSlug = new Map(rooms.map((r) => [String(r._id), circleSlug({ bodies: r.planets, sign: r.sign })]))
	const talks = {}
	for (const d of discussions) {
		const slug = roomSlug.get(String(d.chatroomId))
		talks[slug] = (talks[slug] || 0) + 1
	}
	res.json({
		circles: circles.map((c, i) => {
			const slug = circleSlug(c)
			return { slug, people: people[i], discussions: talks[slug] || 0, open: isOpenTonight(c) }
		}),
	})
})

// The latest conversations anywhere, for looking around.
router.get('/recent', async (req, res) => {
	const active = await Message.aggregate([
		{ $match: { deleted: { $ne: true } } },
		{ $group: { _id: '$discussionId', lastAt: { $max: '$createdAt' } } },
		{ $sort: { lastAt: -1 } },
		{ $limit: 40 },
	])
	const discussions = await Discussion.find({ _id: { $in: active.map((a) => a._id) } }).lean()
	const rooms = await Chatroom.find({ _id: { $in: discussions.map((d) => d.chatroomId) } }).lean()
	const slugs = new Map(
		rooms.filter((r) => r.planets.length && r.sign).map((r) => [String(r._id), circleSlug({ bodies: r.planets, sign: r.sign })]),
	)
	const inCircle = discussions.filter((d) => slugs.has(String(d.chatroomId)))
	const circleOf = new Map(inCircle.map((d) => [String(d._id), slugs.get(String(d.chatroomId))]))
	const recent = await summarise(inCircle)
	res.json({ recent: recent.slice(0, 12).map((d) => ({ ...d, circle: circleOf.get(String(d.id)) })) })
})

router.get('/:slug', async (req, res) => {
	const me = await currentChart(req)
	const members = peopleIn(req.circle)
	const [count, people, rooms] = await Promise.all([
		Chart.countDocuments(members),
		Chart.find({ $and: [members, { visible: { $ne: false } }] }).select('name').limit(24).lean(),
		Chatroom.find(roomFilter(req.circle)).select('_id').lean(),
	])
	const discussions = await Discussion.find({ chatroomId: { $in: rooms.map((r) => r._id) } }).lean()
	res.json({
		slug: circleSlug(req.circle),
		people: { count, names: people.map((p) => p.name) },
		discussions: await summarise(discussions),
		canPost: canPost(me, req.circle),
		open: isOpenTonight(req.circle),
	})
})

router.post('/:slug/discussions', async (req, res) => {
	const me = await currentChart(req)
	requireAccess(me, req.circle)
	const name = text(req.body?.name, { min: 3, max: 140, label: 'The title' })
	const content = text(req.body?.content, { max: 2000, label: 'Your message' })
	const type = TYPES.includes(req.body?.type) ? req.body.type : 'General'
	await slowDown(me)

	const room =
		(await Chatroom.findOne(roomFilter(req.circle)).select('_id').lean()) ||
		(await Chatroom.create({ planets: req.circle.bodies, sign: req.circle.sign, createdBy: me._id }))
	const discussion = await Discussion.create({ name, type, chatroomId: room._id, createdBy: me._id })
	await Message.create({ content, user: me._id, discussionId: discussion._id })
	res.status(201).json({ id: discussion._id })
})

module.exports = router
