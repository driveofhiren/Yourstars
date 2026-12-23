import React, { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import NeedChart from '../components/NeedChart'
import Planet, { PlanetGroup } from '../components/Planet'
import SkyHeader from '../components/SkyHeader'
import NotFound from './NotFound'
import { BODY, signName } from '../astro/bodies'
import { circleTitle } from '../astro/circles'
import { compare, decodeSky, encodeSky } from '../astro/match'
import { loadSample, rarerThanPairs } from '../astro/rarity'
import { useSession } from '../lib/session'
import { listOf, plural } from '../lib/words'

export default function Compare() {
	const { code } = useParams()
	const [params] = useSearchParams()
	const { me } = useSession()
	const them = decodeSky(code)
	const name = (params.get('from') || '').slice(0, 40) || 'Your friend'

	if (code && !them) return <NotFound title="That link is broken">Ask your friend to send it again.</NotFound>

	if (!them) {
		return (
			<>
				<SkyHeader title="Hold two skies up together" art={<PlanetGroup bodies={['Sun', 'Moon']} size={84} />}>
					<p>Send your link. Your friend adds their birth moment and you both see what you share.</p>
				</SkyHeader>
				{me ? <SendLink me={me} /> : <NeedChart submitLabel="Make my link" />}
			</>
		)
	}

	if (!me) {
		return (
			<>
				<SkyHeader title={`${name} wants to compare skies`} art={<PlanetGroup bodies={['Sun', 'Moon']} size={84} />}>
					<p>Add your birth moment to see which planets you share. No account needed.</p>
				</SkyHeader>
				<NeedChart title="When did you arrive?" submitLabel="Compare us" />
			</>
		)
	}

	return <Result me={me} them={them} name={name} />
}

const linkFor = (me) => `${window.location.origin}/with/${encodeSky(me.chart)}?from=${encodeURIComponent(me.name)}`

function SendLink({ me, title = 'Your link' }) {
	const [said, setSaid] = useState('')
	const link = linkFor(me)
	const send = async () => {
		if (navigator.share) {
			try {
				await navigator.share({ title: 'YourStars', text: 'Which planets do we share?', url: link })
				return
			} catch (err) {
				if (err.name === 'AbortError') return
			}
		}
		try {
			await navigator.clipboard.writeText(link)
			setSaid('Copied. Paste it to a friend.')
		} catch {
			setSaid('Select the link above and copy it.')
		}
	}
	return (
		<section className="send">
			<h2>{title}</h2>
			<input type="text" readOnly value={link} aria-label="Your link" onFocus={(e) => e.target.select()} />
			<button className="button" onClick={send}>Send it</button>
			<p className="status" role="status">{said}</p>
			<p className="fine">Whoever opens it sees your first name and signs. Your birth date, time and place are not in the link.</p>
		</section>
	)
}

function Result({ me, them, name }) {
	const [sample, setSample] = useState(null)
	useEffect(() => {
		loadSample().then(setSample).catch(() => {})
	}, [])
	const { known, shared } = compare(me.chart, them)
	const beats = sample ? Math.round(rarerThanPairs(sample, known, shared.length) * 100) : null

	return (
		<>
			<SkyHeader
				title={shared.length ? `You and ${name} share ${plural(shared.length, 'placement')}` : `You and ${name} share no placements`}
				art={<PlanetGroup bodies={shared.length ? shared : ['Rahu']} size={shared.length > 3 ? 52 : 84} phase={me.chart.moonPhase} />}
			>
				<p>
					{shared.length ? `${listOf(shared.map((id) => circleTitle({ bodies: [id], sign: me.chart.signs[id] })))}. ` : 'Opposite skies can still get on. '}
					{beats !== null && shared.length > 0 && beats > 0 && `That is more than ${beats}% of random pairs.`}
				</p>
			</SkyHeader>
			<section className="versus">
				<table>
					<thead>
						<tr>
							<th scope="col"><span className="visually-hidden">Planet</span></th>
							<th scope="col">{me.name}</th>
							<th scope="col">{name}</th>
						</tr>
					</thead>
					<tbody>
						{known.map((id) => (
							<tr key={id} className={shared.includes(id) ? 'shared' : undefined}>
								<th scope="row"><Planet id={id} size={34} />{BODY[id].label}</th>
								<td>{signName(me.chart.signs[id])}</td>
								<td>{signName(them.signs[id])}</td>
							</tr>
						))}
					</tbody>
				</table>
				<div>
					<SendLink me={me} title="Now send yours" />
					<Link to="/circles">Find strangers with even more in common</Link>
				</div>
			</section>
		</>
	)
}
