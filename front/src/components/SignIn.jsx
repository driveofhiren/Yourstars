import React, { useState } from 'react'
import { useSession } from '../lib/session'

const QUIET = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request']
const HELP = {
	'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this site and try again.',
	'auth/network-request-failed': 'Could not reach Google. Check your connection and try again.',
	'auth/unauthorized-domain': 'Sign-in is not set up for this address yet.',
	'auth/internal-error': 'Google’s sign-in could not load. An ad blocker may be stopping it. Allow this site and try again.',
}

export default function SignIn({ children = 'Sign in with Google', quiet = false }) {
	const { signIn, status, syncError, retry } = useSession()
	const [error, setError] = useState('')
	const [busy, setBusy] = useState(false)

	if (status === 'stuck') {
		return (
			<div className="sign-in">
				<p role="alert">You are signed in, but your chart did not load. {syncError}</p>
				<button className="button" onClick={retry}>Try again</button>
			</div>
		)
	}

	const go = async () => {
		setError('')
		setBusy(true)
		try {
			await signIn()
		} catch (err) {
			if (!QUIET.includes(err.code)) setError(HELP[err.code] || `Google sign-in did not work. Try again in a moment.${err.code ? ` (${err.code})` : ''}`)
		}
		setBusy(false)
	}

	return (
		<div className="sign-in">
			<button className={quiet ? 'button button-quiet' : 'button'} onClick={go} disabled={busy || status === 'checking'}>
				{children}
			</button>
			{error && <p className="field-error" role="alert">{error}</p>}
		</div>
	)
}
