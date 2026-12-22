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

module.exports = { connect }
