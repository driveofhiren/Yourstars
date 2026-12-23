import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import BirthForm from '../components/BirthForm'
import NeedChart from '../components/NeedChart'
import Planet from '../components/Planet'
import SignIn from '../components/SignIn'
import SkyHeader from '../components/SkyHeader'
import { useSession } from '../lib/session'

export default function You() {
	const { me, signedIn, status, save, setVisible, signOut, forget, lightPref, setLightPref } = useSession()
	const navigate = useNavigate()
	const [said, setSaid] = useState('')

	if (!me) return <div className="top-gap"><NeedChart /></div>

	const attempt = (action, done) => async () => {
		setSaid('')
		try {
			await action()
			if (done) setSaid(done)
		} catch (err) {
			setSaid(err.message)
		}
	}
	const erase = attempt(async () => {
		const warning = signedIn
			? 'Delete your name, birth details and chart? Messages you posted stay, signed “Former member”. This cannot be undone.'
			: 'Clear your birth details from this browser?'
		if (!window.confirm(warning)) return
		await forget()
		navigate('/')
	})

	return (
		<>
			<SkyHeader title={me.name} art={<Planet id="Ascendant" size={96} />}>
				<p>{signedIn ? 'Your chart is saved to your account.' : 'Your chart is only in this browser.'}</p>
				{!signedIn && status !== 'checking' && <SignIn>Save it with Google</SignIn>}
			</SkyHeader>

			<section className="settings">
				<h2>Birth details</h2>
				<p>Only you can see these.</p>
				<BirthForm
					key={JSON.stringify(me.birth)}
					initial={me}
					submitLabel="Save changes"
					onSubmit={async (person) => {
						await save({ ...person, visible: me.visible })
						navigate('/sky')
					}}
				/>
			</section>

			<section className="settings">
				<h2>Colours</h2>
				<fieldset className="choices">
					<legend className="visually-hidden">Which sky the site wears</legend>
					{[
						['birth', 'The light I was born in', me.chart.timeKnown ? '' : 'Needs a birth time'],
						['now', 'The light outside now', 'Changes through the day'],
					].map(([value, label, hint]) => (
						<label key={value}>
							<input type="radio" name="light" value={value} checked={lightPref === value} onChange={() => setLightPref(value)} />
							{label} {hint && <small>{hint}</small>}
						</label>
					))}
				</fieldset>
			</section>

			<section className="settings">
				<h2>Privacy</h2>
				{signedIn && (
					<label className="check">
						<input type="checkbox" checked={me.visible} onChange={(e) => attempt(() => setVisible(e.target.checked), 'Saved.')()} />
						Show my first name to people who share my placements
					</label>
				)}
				<div className="row">
					{signedIn && <button className="button button-quiet" onClick={attempt(signOut)}>Sign out</button>}
					<button className="button button-quiet" onClick={erase}>{signedIn ? 'Delete my data' : 'Clear my details'}</button>
				</div>
				<p className="status" role="status">{said}</p>
			</section>
		</>
	)
}
