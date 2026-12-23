const { Router } = require('express')
const { Message, Report } = require('../models')
const { HttpError } = require('../errors')
const { byId, currentChart, text } = require('../helpers')

const router = Router()

// "Same here": on or off for this person.
router.put('/:id/same', async (req, res) => {
	const me = await currentChart(req)
	const message = await byId(Message, req.params.id, 'message')
	if (message.deleted) throw new HttpError(404, 'That message is gone')
	await Message.updateOne({ _id: message._id }, { $pull: { likedBy: { userId: me._id } } })
	if (req.body?.on === true) {
		await Message.updateOne(
			{ _id: message._id, 'likedBy.userId': { $ne: me._id } },
			{ $push: { likedBy: { userId: me._id, liked: true } } },
		)
	}
	res.status(204).end()
})

router.delete('/:id', async (req, res) => {
	const me = await currentChart(req)
	const message = await byId(Message, req.params.id, 'message')
	if (String(message.user) !== String(me._id)) throw new HttpError(403, 'You can only delete your own messages')
	await Message.updateOne({ _id: message._id }, { $set: { deleted: true, content: '(deleted)', likedBy: [] } })
	res.status(204).end()
})

router.post('/:id/report', async (req, res) => {
	const me = await currentChart(req)
	const message = await byId(Message, req.params.id, 'message')
	const reason = req.body?.reason ? text(req.body.reason, { max: 500, label: 'The reason' }) : ''
	await Report.updateOne({ message: message._id, by: me._id }, { $set: { reason } }, { upsert: true })
	res.status(204).end()
})

module.exports = router
