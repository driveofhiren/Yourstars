import React from 'react'
import BirthForm from './BirthForm'
import SignIn from './SignIn'
import { useSession } from '../lib/session'

/** Shown wherever a page needs a chart and there is none yet. */
export default function NeedChart({ title = 'First, your own sky', submitLabel = 'Show my sky' }) {
	const { save, signedIn, status, user } = useSession()
	return (
		<section className="start">
			<h2>{title}</h2>
			<BirthForm key={user?.name} defaultName={user?.name.split(' ')[0]} submitLabel={submitLabel} onSubmit={save} />
			{!signedIn && status !== 'checking' && <SignIn quiet>I already have an account</SignIn>}
		</section>
	)
}
