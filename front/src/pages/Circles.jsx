import React from 'react'
import { Link } from 'react-router-dom'
import NeedChart from '../components/NeedChart'
import { PlanetGroup } from '../components/Planet'
import SignIn from '../components/SignIn'
import SkyHeader from '../components/SkyHeader'
import Tonight from '../components/Tonight'
import { BODY } from '../astro/bodies'
import { circleTitle, circlesOf, parseCircle } from '../astro/circles'
import { get } from '../lib/api'
import { useSession } from '../lib/session'
import { useLoad } from '../lib/useLoad'
import { ago, listOf, plural } from '../lib/words'

const GROUPS = [
	['group', 'Planets that stood together'],
	['core', 'Your big three'],
	['single', 'One planet each'],
]

export default function Circles() {
	const { me, signedIn, status } = useSession()
	const mine = me ? circlesOf(me.chart) : []
	const slugs = mine.map((c) => c.slug).join(',')
	const { data, error, reload } = useLoad(signedIn && slugs, async () => {
		const [stats, recent, people] = await Promise.all([get(`/circles?slugs=${slugs}`), get('/circles/recent'), get('/people')])
		return { stats: Object.fromEntries(stats.circles.map((c) => [c.slug, c])), recent: recent.recent, people: people.people }
	})

	if (!me) return <div className="top-gap"><NeedChart title="Your circles come from your chart" /></div>

	return (
		<>
			<SkyHeader title="Your circles" art={<PlanetGroup bodies={mine[0].bodies} size={72} phase={me.chart.moonPhase} />}>
				<p>You belong to {mine.length} of them, by the hour you were born.</p>
			</SkyHeader>

			{!signedIn && status !== 'checking' && (
				<section className="gate">
					<div>
						<h2>See who else is in them</h2>
						<p>Signing in saves your chart and lets you talk. Others see your first name and the placements you share, never your birth details.</p>
					</div>
					<SignIn />
				</section>
			)}
			{error && (
				<p className="note" role="alert">
					{error.message} <button className="link" onClick={reload}>Try again</button>
				</p>
			)}

			<Tonight me={me} />

			<div className="columns">
				<div>
					{GROUPS.map(([kind, title]) => {
						const list = mine.filter((c) => c.kind === kind)
						return (
							list.length > 0 && (
								<section key={kind} className="circle-group">
									<h2>{title}</h2>
									<ul className="circle-list">
										{list.map((c) => (
											<li key={c.slug}>
												<Link to={`/circles/${c.slug}`}>
													<PlanetGroup bodies={c.bodies} size={kind === 'group' ? 48 : 40} phase={me.chart.moonPhase} />
													<span className="circle-name">{c.title}</span>
													<CircleCount stats={data?.stats[c.slug]} />
												</Link>
											</li>
										))}
									</ul>
								</section>
							)
						)
					})}
				</div>
				{data && (
					<aside>
						<section>
							<h2>People talking now</h2>
							{data.recent.length ? (
								<ul className="talk-list">
									{data.recent.map((d) => (
										<li key={d.id}>
											<Link to={`/talk/${d.id}`}>
												<b>{d.name}</b>
												<small>
													{circleTitle(parseCircle(d.circle))}, {plural(d.messages, 'message')}, {ago(d.lastAt)}
												</small>
											</Link>
										</li>
									))}
								</ul>
							) : (
								<p>No conversations yet. The open circle above is a good place for the first one.</p>
							)}
						</section>
						<section>
							<h2>Closest skies to yours</h2>
							{data.people.length ? (
								<ul className="people">
									{data.people.slice(0, 10).map((p, i) => (
										<li key={i}>
											<b>{p.name}</b>
											<PlanetGroup bodies={p.shared} size={26} />
											<small>
												{p.shared.length > 3 ? `Shares ${p.shared.length} placements` : `Shares ${listOf(p.shared.map((id) => BODY[id].label))}`}
											</small>
										</li>
									))}
								</ul>
							) : (
								<p>Nobody here shares a placement with you yet. <Link to="/compare">Send a friend your sky.</Link></p>
							)}
						</section>
					</aside>
				)}
			</div>
		</>
	)
}

function CircleCount({ stats }) {
	if (!stats) return null
	const others = stats.people - 1
	return (
		<span className="circle-count">
			{others > 0 ? `You and ${plural(others, 'other')}` : 'Just you so far'}
			{stats.discussions > 0 && `, ${plural(stats.discussions, 'conversation')}`}
		</span>
	)
}
