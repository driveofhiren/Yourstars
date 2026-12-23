const mongoose = require('mongoose')

let connecting

// One connection per running instance, reused between requests.
function connect() {
	if (mongoose.connection.readyState === 1) return Promise.resolve()
	if (!process.env.MONGO_URI) throw new Error('MONGO_URI is not set')
	connecting ||= mongoose
		.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 })
		.finally(() => (connecting = undefined))
	return connecting
}

async function databaseStatus() {
	if (!process.env.MONGO_URI) return 'MONGO_URI is not set'
	try {
		await connect()
		return 'connected'
	} catch (err) {
		console.error(err)
		return /bad auth|authentication failed/i.test(err.message) ? 'username or password refused' : 'could not be reached'
	}
}

module.exports = { connect, databaseStatus }
