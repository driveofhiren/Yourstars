const { Router } = require('express')
const { Message } = require('../models')
const { HttpError } = require('../errors')
const { byId, canPost, currentChart, openDiscussion, person, requireAccess, slowDown, text } = require('../helpers')

const router = Router()

router.get('/:id', async (req, res) => {
	const me = await currentChart(req)
	const { discussion, circle, slug } = await openDiscussion(req.params.id)
	const all = await Message.find({ discussionId: discussion._id })
		.sort({ createdAt: 1 })
		.limit(1000)
		.populate('user', 'name placements astrologyData')
		.lean()

	// A deleted message stays only while a live reply hangs from it, however far down.
	const known = new Map(all.map((m) => [String(m._id), m]))
	const kept = new Set()
	for (const live of all.filter((m) => !m.deleted)) {
		for (let m = live; m && !kept.has(String(m._id)); m = known.get(String(m.parentMessage))) kept.add(String(m._id))
	}
	const messages = all
		.filter((m) => kept.has(String(m._id)))
		.map((m) => ({
			id: m._id,
			content: m.deleted ? null : m.content,
			by: m.deleted ? null : person(m.user),
			mine: !m.deleted && String(m.user?._id) === String(me._id),
			parent: known.has(String(m.parentMessage)) ? m.parentMessage : null,
			at: m.createdAt,
			same: m.likedBy.filter((l) => l.liked).length,
			iSame: m.likedBy.some((l) => l.liked && String(l.userId) === String(me._id)),
		}))

	res.json({
		id: discussion._id,
		name: discussion.name,
		type: discussion.type || 'General',
		circle: slug,
		canPost: canPost(me, circle),
		messages,
	})
})

router.post('/:id/messages', async (req, res) => {
	const me = await currentChart(req)
	const { discussion, circle } = await openDiscussion(req.params.id)
	requireAccess(me, circle)
	const content = text(req.body?.content, { max: 2000, label: 'Your message' })
	let parentMessage = null
	if (req.body?.parent) {
		const parent = await byId(Message, req.body.parent, 'message')
		if (String(parent.discussionId) !== String(discussion._id)) throw new HttpError(400, 'That message is in another conversation')
		parentMessage = parent._id
	}
	await slowDown(me)
	const message = await Message.create({ content, parentMessage, user: me._id, discussionId: discussion._id })
	res.status(201).json({ id: message._id })
})

module.exports = router
