// Needs a MongoDB to talk to. Defaults to a local one and only ever touches a throwaway database:
//   TEST_MONGO_URI=mongodb://127.0.0.1:27017 npm test
const { after, before, test } = require('node:test')
const assert = require('node:assert/strict')
const mongoose = require('mongoose')
const { exportJWK, generateKeyPair, SignJWT, createLocalJWKSet, jwtVerify } = require('jose')

process.env.MONGO_URI = `${process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017'}/yourstars_test_${process.pid}`
const { createApp } = require('../src/app')
const { moonSign } = require('../src/circles')
const { Chart, Chatroom, Discussion, Message } = require('../src/models')

const SIGN_SLUGS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces']
const birth = { year: 1996, month: 3, day: 14, time: '05:40', place: { name: 'Surat, India', lat: 21.2, lng: 72.83, zone: 'Asia/Kolkata' } }
const placements = { Ascendant: 11, Sun: 11, Moon: 9, Mars: 11, Mercury: 11, Jupiter: 9, Venus: 1, Saturn: 12, Rahu: 6, Ketu: 12 }

let base, server, key
const token = (uid, exp = '1h') => new SignJWT({}).setProtectedHeader({ alg: 'RS256', kid: 'k' }).setSubject(uid).setExpirationTime(exp).sign(key)

async function call(uid, method, path, body) {
	const headers = { 'content-type': 'application/json' }
	if (uid) headers.authorization = `Bearer ${await token(uid)}`
	const res = await fetch(base + path, { method, headers, body: body && JSON.stringify(body) })
	const raw = await res.text()
	return { status: res.status, raw, body: raw ? JSON.parse(raw) : null }
}

before(async () => {
	const pair = await generateKeyPair('RS256')
	key = pair.privateKey
	const jwks = createLocalJWKSet({ keys: [{ ...(await exportJWK(pair.publicKey)), kid: 'k', alg: 'RS256' }] })
	const app = createApp({ verify: async (t) => (await jwtVerify(t, jwks)).payload })
	server = app.listen(0)
	await new Promise((r) => server.once('listening', r))
	base = `http://127.0.0.1:${server.address().port}`

	assert.equal((await call('asha', 'PUT', '/me', { name: 'Asha', birth, placements })).status, 200)
	const ben = { ...placements, Moon: 2, Venus: 4, Ascendant: 5 }
	assert.equal((await call('ben', 'PUT', '/me', { name: 'Ben', birth, placements: ben })).status, 200)
})

after(async () => {
	await mongoose.connection.dropDatabase()
	await mongoose.disconnect()
	server.close()
})

test('the status page says whether the database works, and nothing else', async () => {
	const { status, body } = await call(null, 'GET', '/')
	assert.deepEqual([status, body], [200, { name: 'YourStars API', database: 'connected' }])
})

test('nothing personal is public', async () => {
	for (const path of ['/me', '/people', '/users', '/user/asha', '/circles/recent', '/circles/sun-in-aquarius', '/chatrooms']) {
		assert.equal((await call(null, 'GET', path)).status, 401, path)
	}
	assert.equal((await call('asha', 'GET', '/users')).status, 404)
})

test('expired and forged tokens are refused', async () => {
	const get = (t) => fetch(`${base}/me`, { headers: { authorization: `Bearer ${t}` } })
	assert.equal((await get(await token('asha', '-1h'))).status, 401)
	assert.equal((await get('not.a.token')).status, 401)
})

test('a chart is saved, read back and checked', async () => {
	const { body } = await call('asha', 'GET', '/me')
	assert.equal(body.profile.name, 'Asha')
	assert.deepEqual(body.profile.birth, birth)
	assert.equal(body.profile.signs.Moon, 9)
	assert.equal((await call('stranger', 'GET', '/me')).body.profile, null)

	const bad = async (change) => (await call('asha', 'PUT', '/me', { name: 'Asha', birth, placements, ...change })).status
	assert.equal(await bad({ birth: { ...birth, month: 2, day: 30 } }), 400)
	assert.equal(await bad({ birth: { ...birth, time: '25:00' } }), 400)
	assert.equal(await bad({ birth: { ...birth, place: null } }), 400)
	assert.equal(await bad({ birth: undefined }), 400)
	assert.equal(await bad({ placements: { Sun: 40 } }), 400)
	assert.equal(await bad({ name: { $gt: '' } }), 400)
})

test('people are matched without leaking birth details', async () => {
	const { body, raw } = await call('asha', 'GET', '/people')
	assert.deepEqual(body.people, [{ name: 'Ben', shared: ['Sun', 'Mars', 'Mercury', 'Jupiter', 'Saturn', 'Rahu'] }])
	assert.doesNotMatch(raw, /1996|Surat|72\.83|birth/)

	await call('ben', 'PATCH', '/me', { visible: false })
	assert.deepEqual((await call('asha', 'GET', '/people')).body.people, [])
	assert.deepEqual((await call('asha', 'GET', '/circles/sun-in-aquarius')).body.people, { count: 2, names: ['Asha'] })
	await call('ben', 'PATCH', '/me', { visible: true })
})

test('only people with the placement can post, unless the Moon opens the circle', async () => {
	const post = (uid, slug) => call(uid, 'POST', `/circles/${slug}/discussions`, { name: 'Hello all', content: 'First' })
	assert.equal((await post('asha', 'venus-in-aries')).status, 201)
	assert.equal((await post('ben', 'venus-in-aries')).status, 403)
	assert.equal((await post('ben', 'venus-in-narnia')).status, 404)

	const tonight = `moon-in-${SIGN_SLUGS[moonSign() - 1]}`
	assert.equal((await post('asha', tonight)).status, 201)
	assert.equal((await post('ben', tonight)).status, 201)
	assert.equal((await call('ben', 'GET', `/circles/${tonight}`)).body.open, true)
})

test('a conversation: reply, same here, delete, report', async () => {
	const made = await call('asha', 'POST', '/circles/sun-mars-mercury-in-aquarius/discussions', {
		name: 'Do you argue for fun?', type: 'Question', content: 'I do.',
	})
	assert.equal(made.status, 201)
	const path = `/discussions/${made.body.id}`
	const read = async (uid) => (await call(uid, 'GET', path)).body

	const first = (await read('ben')).messages[0]
	assert.deepEqual([first.by, first.mine], [{ name: 'Asha', moon: 9 }, false])
	assert.equal((await call('ben', 'POST', `${path}/messages`, { content: 'Same', parent: first.id })).status, 201)
	assert.equal((await call('ben', 'POST', `${path}/messages`, { content: '   ' })).status, 400)

	for (const on of [true, true]) await call('ben', 'PUT', `/messages/${first.id}/same`, { on })
	assert.deepEqual([(await read('ben')).messages[0].same, (await read('ben')).messages[0].iSame], [1, true])
	await call('ben', 'PUT', `/messages/${first.id}/same`, { on: false })
	assert.equal((await read('ben')).messages[0].same, 0)

	assert.equal((await call('ben', 'POST', `/messages/${first.id}/report`)).status, 204)
	assert.equal((await call('ben', 'DELETE', `/messages/${first.id}`)).status, 403)
	assert.equal((await call('asha', 'DELETE', `/messages/${first.id}`)).status, 204)
	const left = (await read('ben')).messages
	assert.deepEqual([left.length, left[0].content, left[1].content], [2, null, 'Same'])
	// A live reply keeps every deleted message above it, or it would have nowhere to show.
	const { body: deep } = await call('ben', 'POST', `${path}/messages`, { content: 'Still here', parent: left[1].id })
	await call('ben', 'DELETE', `/messages/${left[1].id}`)
	assert.deepEqual((await read('ben')).messages.map((m) => m.content), [null, null, 'Still here'])
	await call('ben', 'DELETE', `/messages/${deep.id}`)
	assert.equal((await read('ben')).messages.length, 0)
	assert.equal((await call('ben', 'GET', '/discussions/nonsense')).status, 404)
})

test('charts, rooms and messages from the first version still work', async () => {
	const old = (signs) => [{}, Object.fromEntries(Object.entries(signs).map(([k, v]) => [k, { current_sign: v, fullDegree: v * 30 - 15 }]))]
	const vera = await Chart.collection.insertOne({
		id: 'vera', name: 'Vera', year: 1990, month: 7, date: 2, hours: 4, minutes: 5, latitude: 19.07, longitude: 72.88, timezone: 5.5,
		astrologyData: old({ ...placements, Venus: 3, Mercury: 3 }), karma: { Sun: 0 },
	})
	// Two duplicate rooms for one placement, bodies saved in another order.
	const rooms = await Chatroom.collection.insertMany([
		{ planets: ['Venus', 'Mercury'], sign: 3, house: 2, createdBy: vera.insertedId, members: [] },
		{ planets: ['Mercury', 'Venus'], sign: 3, house: 9, createdBy: vera.insertedId, members: [] },
	])
	for (const i of [0, 1]) {
		const d = await Discussion.collection.insertOne({ name: `Old ${i}`, type: 'Debate', chatroomId: rooms.insertedIds[i], createdBy: vera.insertedId })
		await Message.collection.insertOne({
			content: 'From 2024', user: vera.insertedId, discussionId: d.insertedId, parentMessage: null, createdAt: new Date('2024-11-01'),
			likes: 0, likedBy: [{ userId: vera.insertedId, liked: true }, { userId: new mongoose.Types.ObjectId(), liked: false }], replies: [],
		})
	}

	const { profile } = (await call('vera', 'GET', '/me')).body
	assert.equal(profile.birth.time, '04:05')
	assert.equal(profile.birth.place.offset, 5.5)
	const circle = (await call('vera', 'GET', '/circles/mercury-venus-in-gemini')).body
	assert.deepEqual([circle.people.count, circle.canPost, circle.discussions.map((d) => d.name).sort()], [1, true, ['Old 0', 'Old 1']])
	const thread = (await call('vera', 'GET', `/discussions/${circle.discussions[0].id}`)).body
	assert.equal(thread.messages[0].same, 1)
	const stats = (await call('vera', 'GET', '/circles?slugs=mercury-venus-in-gemini,sun-in-aquarius,junk')).body.circles
	assert.deepEqual(stats.map((c) => [c.slug, c.people, c.discussions]), [['mercury-venus-in-gemini', 1, 2], ['sun-in-aquarius', 3, 0]])
	assert.ok((await call('asha', 'GET', '/circles/recent')).body.recent.some((d) => d.circle === 'mercury-venus-in-gemini'))

	// Saving again moves the person to the new format and drops the old fields.
	await call('vera', 'PUT', '/me', { name: 'Vera', birth, placements })
	const raw = await Chart.collection.findOne({ id: 'vera' })
	assert.equal(raw.astrologyData, undefined)
	assert.equal(raw.placements.Venus, 1)
})

test('leaving removes the person but keeps the conversation', async () => {
	const { body } = await call('ben', 'POST', '/circles/sun-in-aquarius/discussions', { name: 'Goodbye', content: 'Leaving' })
	assert.equal((await call('ben', 'DELETE', '/me')).status, 204)
	assert.equal((await call('ben', 'GET', '/me')).body.profile, null)
	assert.equal((await call('ben', 'GET', `/discussions/${body.id}`)).status, 409)
	const thread = (await call('asha', 'GET', `/discussions/${body.id}`)).body
	assert.equal(thread.messages[0].by.name, 'Former member')
})

test('posting is limited to a human pace', async () => {
	const { body } = await call('asha', 'POST', '/circles/sun-in-aquarius/discussions', { name: 'Fast', content: '1' })
	let status = 201
	for (let i = 0; i < 14 && status === 201; i++) status = (await call('asha', 'POST', `/discussions/${body.id}/messages`, { content: 'x' })).status
	assert.equal(status, 429)
})
