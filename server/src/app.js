const express = require('express')
const cors = require('cors')
const { connect } = require('./db')
const { requireUser, verifyFirebaseToken } = require('./auth')

function createApp({ verify = verifyFirebaseToken } = {}) {
	const app = express()
	app.disable('x-powered-by')
	app.use(cors())
	app.use(express.json({ limit: '20kb' }))

	app.get('/', (req, res) => res.json({ ok: true, name: 'YourStars API' }))

	// Everything below needs a signed-in person. Nothing personal is public.
	app.use(requireUser(verify))
	app.use(async (req, res, next) => {
		await connect()
		next()
	})
	app.use('/me', require('./routes/me'))
	app.use('/people', require('./routes/people'))
	app.use('/circles', require('./routes/circles'))
	app.use('/discussions', require('./routes/discussions'))
	app.use('/messages', require('./routes/messages'))

	app.use((req, res) => res.status(404).json({ error: 'Not found' }))
	app.use((err, req, res, next) => {
		const status = err.status || 500
		if (status >= 500) console.error(err)
		res.status(status).json({ error: status >= 500 ? 'Something went wrong on our side' : err.message })
	})
	return app
}

module.exports = { createApp }
