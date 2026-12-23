// The API for testing on your own computer. Uses a throwaway database with sample people,
// so it needs no MongoDB install, ignores .env, and can never reach the live data.
// Everything is wiped when it stops.
const { MongoMemoryServer } = require('mongodb-memory-server-core')
const { connect } = require('../src/db')
const { Chart, Chatroom, Discussion, Message } = require('../src/models')
const { createApp } = require('../src/app')

const PORT = 3333
const MINUTE = 60000
const NAMES = ['Ravi', 'Meera', 'Tomas', 'Ines', 'Kabir', 'Leila', 'Jun', 'Priya', 'Noah', 'Sana', 'Arjun', 'Mina', 'Dev', 'Olga', 'Farah', 'Luca']
const PEOPLE = 80
const PLACES = [
	{ name: 'Surat, Gujarat, India', lat: 21.2, lng: 72.83, zone: 'Asia/Kolkata' },
	{ name: 'London, England, United Kingdom', lat: 51.51, lng: -0.13, zone: 'Europe/London' },
	{ name: 'New York City, New York, United States', lat: 40.71, lng: -74.01, zone: 'America/New_York' },
]
const TALKS = {
	Sun: ['When do you feel most like yourself?', 'Early, before anyone needs anything from me.', 'Same, but late at night.'],
	Moon: ['What calms you down fastest?', 'A long walk with no destination.', 'Cooking something slow.'],
}

async function addSamplePeople() {
	const { chartOf } = await import('../../front/src/astro/ephemeris.js')
	const people = await Chart.insertMany(
		Array.from({ length: PEOPLE }, (_, i) => {
			const birth = {
				year: 1970 + ((i * 7) % 40),
				month: (i % 12) + 1,
				day: ((i * 11) % 28) + 1,
				time: `${String((i * 5) % 24).padStart(2, '0')}:20`,
				place: PLACES[i % PLACES.length],
			}
			return { id: `sample-${i}`, name: NAMES[i % NAMES.length], birth, placements: chartOf(birth).signs }
		}),
	)

	// One conversation in every Sun and Moon circle, so there is one waiting whatever your chart is.
	for (const [body, [question, answer, reply]] of Object.entries(TALKS)) {
		for (let sign = 1; sign <= 12; sign++) {
			const [first, second] = people.filter((p) => p.placements[body] === sign)
			if (!first) continue
			const room = await Chatroom.create({ planets: [body], sign, createdBy: first._id })
			const talk = await Discussion.create({ name: question, type: 'Question', chatroomId: room._id, createdBy: first._id })
			const opening = await Message.create({
				content: answer, user: first._id, discussionId: talk._id, createdAt: new Date(Date.now() - (60 + sign) * MINUTE),
			})
			if (second) {
				await Message.create({
					content: reply, user: second._id, discussionId: talk._id, parentMessage: opening._id, createdAt: new Date(Date.now() - (20 + sign) * MINUTE),
				})
			}
		}
	}
}

async function main() {
	console.log('Starting a throwaway database. The first time, this downloads MongoDB and can take a few minutes.')
	const mongo = await MongoMemoryServer.create()
	let stopping = false
	const stop = async () => {
		if (stopping) return
		stopping = true
		await mongo.stop()
		process.exit(0)
	}
	process.on('SIGINT', stop)
	process.on('SIGTERM', stop)

	process.env.MONGO_URI = mongo.getUri('yourstars_local')
	await connect()
	await addSamplePeople()
	createApp()
		.listen(PORT, () => console.log(`API ready on http://localhost:${PORT} with ${PEOPLE} sample people`))
		.on('error', async (err) => {
			console.error(err.code === 'EADDRINUSE' ? `Port ${PORT} is already in use. Close the other program and try again.` : err)
			await mongo.stop()
			process.exit(1)
		})
}

main().catch((err) => {
	console.error(err)
	process.exit(1)
})
