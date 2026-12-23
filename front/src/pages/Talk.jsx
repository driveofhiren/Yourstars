import React, { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import NeedChart from '../components/NeedChart'
import { PlanetGroup } from '../components/Planet'
import SignIn from '../components/SignIn'
import SkyHeader from '../components/SkyHeader'
import NotFound from './NotFound'
import { signName } from '../astro/bodies'
import { circleTitle, parseCircle } from '../astro/circles'
import { del, get, post, put } from '../lib/api'
import { useSession } from '../lib/session'
import { useLoad } from '../lib/useLoad'
import { ago } from '../lib/words'

const REFRESH = 10000

export default function Talk() {
	const { id } = useParams()
	const { me, signedIn, status } = useSession()
	const { data, error, loading, reload } = useLoad(signedIn && me && id, () => get(`/discussions/${id}`))
	const [replyTo, setReplyTo] = useState(null)

	// New messages arrive while the page is in view.
	useEffect(() => {
		if (!data) return
		const timer = setInterval(() => document.visibilityState === 'visible' && reload(), REFRESH)
		return () => clearInterval(timer)
	}, [Boolean(data), reload])

	if (!me) return <div className="top-gap"><NeedChart title="Conversations need a sky" /></div>
	if (!signedIn) {
		return (
			<SkyHeader title="Sign in to read this" art={<PlanetGroup bodies={['Mercury']} size={84} />}>
				{status !== 'checking' && <SignIn />}
			</SkyHeader>
		)
	}
	if (error?.status === 404) return <NotFound title="That conversation is gone">It may have been removed.</NotFound>
	if (loading) return <p className="waiting" role="status">Loading the conversation</p>
	if (!data) {
		return (
			<p className="note top-gap" role="alert">
				{error?.message} <button className="link" onClick={reload}>Try again</button>
			</p>
		)
	}

	const circle = parseCircle(data.circle)
	const children = {}
	for (const m of data.messages) (children[m.parent || 'top'] ||= []).push(m)
	// Replies sit one step in, however deep they go, so long threads stay readable on a phone.
	const repliesTo = (message) => (children[message.id] || []).flatMap((m) => [{ ...m, to: message.by?.name }, ...repliesTo(m)])
	const actions = { reload, canPost: data.canPost, replyTo, setReplyTo, discussion: id }

	return (
		<>
			<SkyHeader
				title={data.name}
				back={<Link className="back" to={`/circles/${data.circle}`}>{circleTitle(circle)}</Link>}
				art={<PlanetGroup bodies={circle.bodies} size={64} />}
			/>
			<div className="thread">
				<ol>
					{(children.top || []).map((m) => (
						<li key={m.id}>
							<Message message={m} {...actions} />
							{children[m.id] && (
								<ol>
									{repliesTo(m).map((r) => (
										<li key={r.id}>
											<Message message={r} {...actions} />
										</li>
									))}
								</ol>
							)}
						</li>
					))}
				</ol>
				{data.canPost ? (
					<Write label="Add to this" discussion={id} onDone={reload} />
				) : (
					<p className="note">Only people with {circleTitle(circle)} can post here. You can still say “same here”.</p>
				)}
			</div>
		</>
	)
}

function Message({ message: m, reload, canPost, replyTo, setReplyTo, discussion }) {
	const [error, setError] = useState('')
	const [reported, setReported] = useState(false)
	const run = async (action) => {
		setError('')
		try {
			await action()
			await reload()
		} catch (err) {
			setError(err.message)
		}
	}
	if (m.content === null) return <p className="message message-gone">Message deleted</p>

	return (
		<article className="message">
			<header>
				<b>{m.by.name}</b>
				{m.by.moon && <span>Moon in {signName(m.by.moon)}</span>}
				<time dateTime={m.at}>{ago(m.at)}</time>
			</header>
			{m.to && <p className="to">to {m.to}</p>}
			<p className="words">{m.content}</p>
			<footer>
				<button aria-pressed={m.iSame} onClick={() => run(() => put(`/messages/${m.id}/same`, { on: !m.iSame }))}>
					Same here{m.same > 0 && <b> {m.same}</b>}
				</button>
				{canPost && <button onClick={() => setReplyTo(replyTo === m.id ? null : m.id)}>{replyTo === m.id ? 'Cancel' : 'Reply'}</button>}
				{m.mine ? (
					<button onClick={() => window.confirm('Delete this message?') && run(() => del(`/messages/${m.id}`))}>Delete</button>
				) : (
					<button disabled={reported} onClick={() => run(async () => { await post(`/messages/${m.id}/report`); setReported(true) })}>
						{reported ? 'Reported' : 'Report'}
					</button>
				)}
			</footer>
			{error && <p className="field-error" role="alert">{error}</p>}
			{replyTo === m.id && (
				<Write
					label={`Reply to ${m.by.name}`}
					discussion={discussion}
					parent={m.id}
					focus
					onDone={() => {
						setReplyTo(null)
						return reload()
					}}
				/>
			)}
		</article>
	)
}

function Write({ label, discussion, parent, focus, onDone }) {
	const [content, setContent] = useState('')
	const [error, setError] = useState('')
	const [busy, setBusy] = useState(false)
	const box = useRef(null)
	const fieldId = `write-${parent || 'new'}`
	useEffect(() => {
		if (focus) box.current.focus()
	}, [focus])

	const submit = async (e) => {
		e.preventDefault()
		if (busy) return
		if (!content.trim()) return box.current.focus()
		setBusy(true)
		setError('')
		try {
			await post(`/discussions/${discussion}/messages`, { content, parent })
			setContent('')
			await onDone()
		} catch (err) {
			setError(err.message)
		}
		setBusy(false)
	}

	return (
		<form className="write" onSubmit={submit}>
			<label htmlFor={fieldId}>{label}</label>
			<textarea
				id={fieldId}
				ref={box}
				rows={2}
				maxLength={2000}
				value={content}
				onChange={(e) => setContent(e.target.value)}
				onKeyDown={(e) => {
					if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit(e)
				}}
			/>
			{error && <p className="field-error" role="alert">{error}</p>}
			<button className="button" disabled={busy}>Send</button>
		</form>
	)
}
