const mongoose = require('mongoose')
const { Chart, Chatroom, Discussion, Message } = require('./models')
const { HttpError } = require('./errors')
const { circleSlug, holds, isOpenTonight, signsOf } = require('./circles')

async function currentChart(req) {
	const chart = await Chart.findOne({ id: req.uid }).lean()
	if (!chart) throw new HttpError(409, 'Save your chart first')
	return chart
}

const canPost = (chart, circle) => holds(chart, circle) || isOpenTonight(circle)

function requireAccess(chart, circle) {
	if (!canPost(chart, circle)) throw new HttpError(403, 'Only people with this placement can post here')
}

function text(value, { max, min = 1, label }) {
	const clean = typeof value === 'string' ? value.trim() : ''
	if (clean.length < min) throw new HttpError(400, `${label} is too short`)
	if (clean.length > max) throw new HttpError(400, `${label} can be up to ${max} characters`)
	return clean
}

async function byId(Model, id, label) {
	const doc = mongoose.isValidObjectId(id) ? await Model.findById(id).lean() : null
	if (!doc) throw new HttpError(404, `That ${label} is gone`)
	return doc
}

async function openDiscussion(id) {
	const discussion = await byId(Discussion, id, 'conversation')
	const room = await Chatroom.findById(discussion.chatroomId).lean()
	if (!room?.planets?.length || !room.sign) throw new HttpError(404, 'That conversation is gone')
	const circle = { bodies: room.planets, sign: room.sign }
	return { discussion, circle, slug: circleSlug(circle) }
}

async function slowDown(chart) {
	const recent = await Message.countDocuments({ user: chart._id, createdAt: { $gt: new Date(Date.now() - 60000) } })
	if (recent >= 12) throw new HttpError(429, 'You are posting very fast. Give it a minute.')
}

const person = (chart) => (chart ? { name: chart.name, moon: signsOf(chart).Moon || null } : { name: 'Former member', moon: null })

/** Message count, last activity and author for each discussion, newest activity first. */
async function summarise(discussions) {
	const ids = discussions.map((d) => d._id)
	const [counts, authors] = await Promise.all([
		Message.aggregate([
			{ $match: { discussionId: { $in: ids }, deleted: { $ne: true } } },
			{ $group: { _id: '$discussionId', messages: { $sum: 1 }, lastAt: { $max: '$createdAt' } } },
		]),
		Chart.find({ _id: { $in: discussions.map((d) => d.createdBy) } }).lean(),
	])
	const count = new Map(counts.map((c) => [String(c._id), c]))
	const author = new Map(authors.map((a) => [String(a._id), a]))
	return discussions
		.map((d) => ({
			id: d._id,
			name: d.name,
			type: d.type || 'General',
			by: person(author.get(String(d.createdBy))),
			messages: count.get(String(d._id))?.messages || 0,
			lastAt: count.get(String(d._id))?.lastAt || d._id.getTimestamp(),
		}))
		.sort((a, b) => b.lastAt - a.lastAt)
}

module.exports = { byId, canPost, currentChart, openDiscussion, person, requireAccess, slowDown, summarise, text }
