const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const https = require('node:https')
const http = require('node:http')
const { SignJWT, exportJWK, generateKeyPair } = require('jose')
const { verifyFirebaseToken } = require('../src/auth')

// Stands in for Google's public key address, so the real check runs with keys we can sign with.
const PROJECT = 'yourstars-911b9'
const realGet = https.get
let google, signer, stranger

before(async () => {
	process.env.FIREBASE_PROJECT_ID = PROJECT
	signer = await generateKeyPair('RS256')
	stranger = await generateKeyPair('RS256')
	const jwk = { ...(await exportJWK(signer.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' }
	google = http.createServer((_, res) => res.setHeader('content-type', 'application/json').end(JSON.stringify({ keys: [jwk] })))
	await new Promise((done) => google.listen(0, done))
	https.get = (url, options) => {
		assert.match(String(url), /^https:\/\/www\.googleapis\.com\/.*securetoken/)
		return http.get(`http://127.0.0.1:${google.address().port}`, { ...options, agent: undefined })
	}
})
after(() => {
	https.get = realGet
	google.close()
})

const token = ({ key = signer.privateKey, issuer = `https://securetoken.google.com/${PROJECT}`, audience = PROJECT, expires = '1h' } = {}) =>
	new SignJWT({ name: 'Asha' }).setProtectedHeader({ alg: 'RS256', kid: 'k1' }).setSubject('uid-1').setIssuer(issuer).setAudience(audience).setIssuedAt().setExpirationTime(expires).sign(key)

test('a token signed by Google for this project is accepted', async () => {
	assert.equal((await verifyFirebaseToken(await token())).sub, 'uid-1')
})

test('anything else is refused', async () => {
	const bad = {
		'signed by someone else': { key: stranger.privateKey },
		'for another project': { audience: 'other-app' },
		'from another issuer': { issuer: 'https://example.com' },
		expired: { expires: '-1h' },
	}
	for (const [name, options] of Object.entries(bad)) await assert.rejects(verifyFirebaseToken(await token(options)), name)
})
