import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Kundli from '../components/Kundli'
import NeedChart from '../components/NeedChart'
import Planet, { PlanetGroup } from '../components/Planet'
import SkyWheel from '../components/SkyWheel'
import { BODIES } from '../astro/bodies'
import { circleSlug, circleTitle, circlesOf } from '../astro/circles'
import { LIGHT_LINE, facts, houseLine, nakshatra, placementLine, skyLine } from '../astro/describe'
import { loadSample, oneIn, rarityText } from '../astro/rarity'
import { shareCard } from '../lib/shareCard'
import { useSession } from '../lib/session'
import { listOf } from '../lib/words'

export default function Sky() {
	const { me } = useSession()
	if (!me) return <div className="top-gap"><NeedChart /></div>
	return <YourSky me={me} />
}

function YourSky({ me }) {
	const { chart, name } = me
	const wheel = useRef(null)
	const [sample, setSample] = useState(null)
	const [lit, setLit] = useState([])
	const [sharing, setSharing] = useState('')

	useEffect(() => {
		loadSample().then(setSample).catch(() => {})
	}, [])

	const ranked = sample
		? circlesOf(chart)
				.map((c) => ({ ...c, n: oneIn(sample, c) }))
				.sort((a, b) => (b.n ?? Infinity) - (a.n ?? Infinity) || b.bodies.length - a.bodies.length)
		: []
	const rarest = ranked[0]
	const headline = chart.timeKnown ? `${name} ${LIGHT_LINE[chart.light]}` : `${name}’s sky`

	const share = async () => {
		setSharing('Making your card')
		try {
			setSharing(await shareCard({ svg: wheel.current, headline, line: rarest ? `${rarest.title}: ${rarityText(rarest.n)}` : skyLine(chart) }))
		} catch {
			setSharing('The card could not be made in this browser.')
		}
	}

	return (
		<>
			<section className="mine">
				<div className="mine-words">
					<h1>{headline}</h1>
					<p>{skyLine(chart)}</p>
					{rarest && (
						<Link className="rarest" to={`/circles/${rarest.slug}`} onMouseEnter={() => setLit(rarest.bodies)} onMouseLeave={() => setLit([])}>
							<PlanetGroup bodies={rarest.bodies} size={52} phase={chart.moonPhase} />
							<span>
								<b>{rarest.title}</b> Your rarest circle, {rarityText(rarest.n)}
							</span>
						</Link>
					)}
					<div className="row">
						<button className="button" onClick={share}>Share my sky</button>
						<Link className="button button-on-sky" to="/compare">Compare with a friend</Link>
					</div>
					<p className="status" role="status">{sharing}</p>
				</div>
				<SkyWheel svgRef={wheel} degrees={chart.degrees} phase={chart.moonPhase} lit={lit} label={`The sky when ${name} was born`} />
			</section>

			<section className="placements">
				<h2>Where everything stood</h2>
				{chart.unsure.length > 0 && (
					<p className="note">
						{listOf(chart.unsure)} changed sign on your birthday, so without a birth time we leave {chart.unsure.length > 1 ? 'them' : 'it'} out
						rather than guess. <Link to="/you">Add a time</Link>
					</p>
				)}
				<ul>
					{BODIES.filter((b) => chart.signs[b.id] && !chart.unsure.includes(b.id)).map((b) => {
						const circle = { bodies: [b.id], sign: chart.signs[b.id] }
						const house = houseLine(b.id, chart)
						return (
							<li key={b.id}>
								<Link to={`/circles/${circleSlug(circle)}`} onMouseEnter={() => setLit([b.id])} onMouseLeave={() => setLit([])}>
									<Planet id={b.id} size={56} phase={chart.moonPhase} />
									<div>
										<h3>
											{circleTitle(circle)}
											{chart.retro.includes(b.id) && <small> moving backwards</small>}
										</h3>
										<p>{placementLine(b.id, chart.signs[b.id])}</p>
										<p className="facts">
											{facts(
												house,
												b.id === 'Moon' && chart.timeKnown && `nakshatra ${nakshatra(chart.degrees.Moon)}`,
												sample && rarityText(oneIn(sample, circle)),
											)}
										</p>
									</div>
								</Link>
							</li>
						)
					})}
				</ul>
				<p className="fine">Rarity is counted from 10,000 simulated births between 1950 and 2010.</p>
			</section>

			{chart.timeKnown && (
				<section className="as-kundli">
					<div>
						<h2>The same sky as a kundli</h2>
						<p>The North Indian layout, for anyone who grew up reading it. The numbers are signs, 1 for Aries to 12 for Pisces.</p>
					</div>
					<Kundli signs={chart.signs} />
				</section>
			)}
		</>
	)
}
