import React, { useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import BirthForm from '../components/BirthForm'
import DragSky from '../components/DragSky'
import { PlanetGroup } from '../components/Planet'
import SignIn from '../components/SignIn'
import Tonight from '../components/Tonight'
import { chartAt } from '../astro/ephemeris'
import { circlesOf } from '../astro/circles'
import { guessPlace } from '../astro/place'
import { useSession } from '../lib/session'
import { clock } from '../lib/words'

export default function Home() {
	const { me, save, signedIn, user, setPreview } = useSession()
	const navigate = useNavigate()
	useEffect(() => () => setPreview(null), [setPreview])

	const now = useMemo(() => new Date(), [])
	const newborn = useMemo(() => circlesOf(chartAt(now, guessPlace())).slice(0, 5), [now])

	return (
		<>
			<DragSky onLight={setPreview}>
				<h1>
					<span>Meet the</span> <span>people born</span> <span>under your sky</span>
				</h1>
			</DragSky>

			<section className="start" id="start">
				{me ? (
					<div className="start-back">
						<h2>Welcome back, {me.name}</h2>
						<div className="row">
							<Link className="button" to="/sky">Open your sky</Link>
							<Link className="button button-quiet" to="/circles">See your circles</Link>
						</div>
					</div>
				) : (
					<>
						<h2>When did you arrive?</h2>
						<BirthForm
							key={user?.name}
							defaultName={user?.name.split(' ')[0]}
							submitLabel="Show my sky"
							onSubmit={async (person) => {
								await save(person)
								setPreview(null)
								navigate('/sky')
							}}
						/>
						<p className="fine">Free, and no account needed. Your birth details stay in this browser until you choose to sign in.</p>
					</>
				)}
			</section>

			<section className="explain">
				<div className="explain-words">
					<h2>Every placement is a room</h2>
					<p>
						Where the planets stood when you were born decides which circles you belong to. Some hold one person in twelve. Some
						hold one in several hundred, and those are the ones worth finding.
					</p>
					<p>A baby born near you at {clock(now)} today would walk straight into these.</p>
				</div>
				<ul className="rooms">
					{newborn.map((c) => (
						<li key={c.slug}>
							<PlanetGroup bodies={c.bodies} size={44} />
							{c.title}
						</li>
					))}
				</ul>
			</section>

			<Tonight me={me} linked={Boolean(me)} />

			<section className="explain explain-last">
				<div className="explain-words">
					<h2>Then hold it up against a friend’s</h2>
					<p>
						Send a link and see which planets you share. The link carries your signs and first name. Your birth date, time and
						place are never in it, and nobody on YourStars can see them.
					</p>
				</div>
				<div className="row">
					{me ? <Link className="button" to="/compare">Compare skies</Link> : <a className="button" href="#start">Start with your own</a>}
					{!signedIn && <SignIn quiet>I already have an account</SignIn>}
				</div>
			</section>
		</>
	)
}
