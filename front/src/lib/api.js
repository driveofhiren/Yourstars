import { idToken } from './firebase'

const BASE =
	import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:3333' : 'https://yourstars-lj6b.vercel.app')

export class ApiError extends Error {
	constructor(status, message) {
		super(message)
		this.status = status
	}
}

async function send(method, path, body) {
	const token = await idToken()
	let res
	try {
		res = await fetch(BASE + path, {
			method,
			headers: {
				...(token && { Authorization: `Bearer ${token}` }),
				...(body && { 'Content-Type': 'application/json' }),
			},
			body: body && JSON.stringify(body),
		})
	} catch {
		throw new ApiError(0, 'Could not reach YourStars. Check your connection and try again.')
	}
	const data = res.status === 204 ? null : await res.json().catch(() => null)
	if (!res.ok) throw new ApiError(res.status, data?.error || 'Something went wrong. Try again in a moment.')
	return data
}

export const get = (path) => send('GET', path)
export const post = (path, body) => send('POST', path, body)
export const put = (path, body) => send('PUT', path, body)
export const patch = (path, body) => send('PATCH', path, body)
export const del = (path) => send('DELETE', path)
