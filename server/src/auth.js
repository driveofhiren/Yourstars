const { createRemoteJWKSet, jwtVerify } = require('jose')
const { HttpError } = require('./errors')

const KEYS = new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
let keys

// Checks the token Firebase gives the browser at sign-in. Uses Google's public keys, so no secret is needed.
async function verifyFirebaseToken(token) {
	const project = process.env.FIREBASE_PROJECT_ID || 'yourstars-911b9'
	keys ||= createRemoteJWKSet(KEYS)
	const { payload } = await jwtVerify(token, keys, {
		issuer: `https://securetoken.google.com/${project}`,
		audience: project,
		algorithms: ['RS256'],
	})
	return payload
}

const requireUser = (verify) => async (req, res, next) => {
	const token = /^Bearer (.+)$/.exec(req.get('authorization') || '')?.[1]
	if (!token) throw new HttpError(401, 'Sign in first')
	let payload
	try {
		payload = await verify(token)
	} catch (err) {
		// A bad token is the caller's problem; failing to reach Google's keys is ours.
		const ours = ['ERR_JWKS_TIMEOUT', 'ERR_JOSE_GENERIC'].includes(err.code) || !err.code?.startsWith('ERR_J')
		if (ours) throw err
		throw new HttpError(401, 'Your session has expired. Sign in again.')
	}
	if (!payload.sub) throw new HttpError(401, 'Sign in first')
	req.uid = payload.sub
	next()
}

module.exports = { requireUser, verifyFirebaseToken }
