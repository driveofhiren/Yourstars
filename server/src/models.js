const mongoose = require('mongoose')
const { BODIES } = require('./circles')

const { Schema } = mongoose
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name })

// One person. Collection and field names match the first version of the app, so old data still loads.
const Chart = mongoose.model(
	'Chart',
	new Schema({
		id: { type: String, required: true, index: true }, // Firebase uid
		name: { type: String, required: true },
		visible: { type: Boolean, default: true },
		birth: {
			type: new Schema(
				{
					year: Number,
					month: Number,
					day: Number,
					time: String,
					place: { name: String, lat: Number, lng: Number, zone: String },
				},
				{ _id: false },
			),
		},
		// Body name to sign number, only for placements we are sure of.
		placements: { type: new Schema(Object.fromEntries(BODIES.map((b) => [b, Number])), { _id: false }) },

		// First-version fields. Read for people who have not saved their chart again since.
		year: Number,
		month: Number,
		date: Number,
		hours: Number,
		minutes: Number,
		latitude: Number,
		longitude: Number,
		timezone: Number,
		astrologyData: { type: Array, default: undefined },
	}),
)

// A circle: one or more bodies in one sign. Older data can hold several for the same placement.
const Chatroom = mongoose.model(
	'Chatroom',
	new Schema({
		planets: [String],
		sign: Number,
		createdBy: ref('Chart'),
		createdAt: { type: Date, default: Date.now },
	}).index({ sign: 1 }),
)

const Discussion = mongoose.model(
	'Discussion',
	new Schema({
		name: String,
		type: String,
		chatroomId: { ...ref('Chatroom'), index: true },
		createdBy: ref('Chart'),
	}),
)

const Message = mongoose.model(
	'Message',
	new Schema({
		content: { type: String, required: true },
		user: { ...ref('Chart'), index: true },
		discussionId: { ...ref('Discussion'), index: true },
		parentMessage: { ...ref('Message'), default: null },
		createdAt: { type: Date, default: Date.now },
		deleted: Boolean,
		likedBy: [{ _id: false, userId: ref('Chart'), liked: Boolean }],
	}),
)

const Report = mongoose.model(
	'Report',
	new Schema({
		message: ref('Message'),
		by: ref('Chart'),
		reason: String,
		createdAt: { type: Date, default: Date.now },
	}),
)

module.exports = { Chart, Chatroom, Discussion, Message, Report }
