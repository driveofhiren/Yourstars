import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import NeedChart from '../components/NeedChart'
import { PlanetGroup } from '../components/Planet'
import SignIn from '../components/SignIn'
import SkyHeader from '../components/SkyHeader'
import NotFound from './NotFound'
import { circleTitle, holdsCircle, parseCircle } from '../astro/circles'
import { placementLine } from '../astro/describe'
import { promptsFor } from '../astro/prompts'
import { loadSample, oneIn, rarityText } from '../astro/rarity'
import { get, post } from '../lib/api'
import { useSession } from '../lib/session'
import { useLoad } from '../lib/useLoad'
import { ago, listOf, plural } from '../lib/words'

export default function Circle() {
	const { slug } = useParams()
	const circle = parseCircle(slug)
	const { me, signedIn, status } = useSession()
	const [sample, setSample] = useState(null)
	const { data, error, loading, reload } = useLoad(circle && signedIn && me && slug, () => get(`/circles/${slug}`))

	useEffect(() => {
		loadSample().then(setSample).catch(() => {})
	}, [])

	if (!circle) return <NotFound title="No such circle">Circles are named after placements, like Moon in Scorpio.</NotFound>

	const inside = me && holdsCircle(me.chart.signs, circle) && !circle.bodies.some((b) => me.chart.unsure.includes(b))

	return (
		<>
			<SkyHeader
				title={circleTitle(circle)}
				back={<Link className="back" to="/circles">All circles</Link>}
				art={<PlanetGroup bodies={circle.bodies} size={circle.bodies.length > 3 ? 56 : 84} phase={me?.chart.moonPhase} />}
			>
				<p>{circle.bodies.slice(0, 3).map((id) => placementLine(id, circle.sign)).join(' ')}</p>
				<p>
					{sample && <>Held by {rarityText(oneIn(sample, circle))}. </>}
					{me && (inside ? 'You are one of them.' : 'Not in your chart, so you are visiting.')}
				</p>
			</SkyHeader>

			{!me ? (
				<NeedChart title="Is this in your sky?" submitLabel="Check my sky" />
			) : !signedIn ? (
				status !== 'checking' && (
					<section className="gate">
						<div>
							<h2>Sign in to read and talk</h2>
							<p>Others see your first name and the placements you share, never your birth details.</p>
						</div>
						<SignIn />
					</section>
				)
			) : (
				<div className="columns">
					<div>
						{error && (
							<p className="note" role="alert">
								{error.message} <button className="link" onClick={reload}>Try again</button>
							</p>
						)}
						{loading && <p className="waiting" role="status">Loading the circle</p>}
						{data && (
							<>
								{data.canPost ? (
									<Start slug={slug} circle={circle} first={!data.discussions.length} open={data.open && !inside} asked={data.discussions.map((d) => d.name)} />
								) : (
									<p className="note">Only people with {circleTitle(circle)} can post here. You can read everything.</p>
								)}
								<section>
									<h2>Conversations</h2>
									{data.discussions.length ? (
										<ul className="talk-list talk-list-big">
											{data.discussions.map((d) => (
												<li key={d.id}>
													<Link to={`/talk/${d.id}`}>
														<b>{d.name}</b>
														<small>
															{d.type !== 'General' && `${d.type}, `}started by {d.by.name}, {plural(d.messages, 'message')}, {ago(d.lastAt)}
														</small>
													</Link>
												</li>
											))}
										</ul>
									) : (
										<p>Quiet so far.{data.canPost && ' Whatever you ask first will be the first thing the next person sees.'}</p>
									)}
								</section>
							</>
						)}
					</div>
					{data && (
						<aside>
							<h2>{plural(data.people.count, 'person', 'people')} here</h2>
							{data.people.names.length > 0 && <p>{listOf(data.people.names)}</p>}
							<Link to="/compare">Bring a friend</Link>
						</aside>
					)}
				</div>
			)}
		</>
	)
}

function Start({ slug, circle, first, open, asked }) {
	const navigate = useNavigate()
	const [title, setTitle] = useState('')
	const [content, setContent] = useState('')
	const [error, setError] = useState('')
	const [busy, setBusy] = useState(false)
	const answer = useRef(null)
	const prompts = promptsFor(circle).filter((p) => !asked.includes(p))

	const submit = async (e) => {
		e.preventDefault()
		if (title.trim().length < 3) return setError('Give it a title people can answer')
		if (!content.trim()) {
			setError('Add your own answer first. It makes it easier for others to follow.')
			return answer.current.focus()
		}
		setBusy(true)
		try {
			const { id } = await post(`/circles/${slug}/discussions`, {
				name: title,
				content,
				type: title.trim().endsWith('?') ? 'Question' : 'General',
			})
			navigate(`/talk/${id}`)
		} catch (err) {
			setError(err.message)
			setBusy(false)
		}
	}

	return (
		<form className="composer" onSubmit={submit}>
			<h2>{first ? 'Ask the first question' : 'Start a conversation'}</h2>
			{open && <p>The Moon is passing through, so this circle is open to you today.</p>}
			<div className="prompts">
				{prompts.map((p) => (
					<button
						type="button"
						key={p}
						aria-pressed={title === p}
						onClick={() => {
							setTitle(p)
							setError('')
							answer.current.focus()
						}}
					>
						{p}
					</button>
				))}
			</div>
			<label htmlFor="talk-title">{prompts.length ? 'Or your own' : 'Your question'}</label>
			<input id="talk-title" type="text" maxLength={140} value={title} onChange={(e) => setTitle(e.target.value)} />
			<label htmlFor="talk-answer">Your answer to start it off</label>
			<textarea id="talk-answer" ref={answer} rows={3} maxLength={2000} value={content} onChange={(e) => setContent(e.target.value)} />
			{error && <p className="field-error" role="alert">{error}</p>}
			<button className="button" disabled={busy}>Post it</button>
		</form>
	)
}
