require('dotenv').config()
const { createApp } = require('./src/app')

const app = createApp()

// Vercel imports the app; everywhere else we listen ourselves.
if (require.main === module) {
	const port = process.env.PORT || 3333
	app.listen(port, () => console.log(`YourStars API on http://localhost:${port}`))
}

module.exports = app
