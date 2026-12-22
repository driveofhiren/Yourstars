import React, { useId, useMemo } from 'react'
import { BODY, SIGNS } from '../astro/bodies'
import { norm } from '../astro/ephemeris'
import { PlanetMark } from './Planet'
import { LABEL_GAP, RING, TEXT, at, placeBodies } from './skyLayout'

const RIM = 100
const xy = (angle, r) => at(angle, r).map((n) => n.toFixed(2)).join(',')

const wedge = (from, to, outer, inner) =>
	`M${xy(from, outer)}A${outer},${outer} 0 0 0 ${xy(to, outer)}L${xy(to, inner)}A${inner},${inner} 0 0 1 ${xy(from, inner)}Z`

/**
 * The sky at one moment. East is on the left, where things rise; the line across is the horizon.
 * `half` draws only what is above it. Without `rising` there is no horizon, just the zodiac.
 */
export default function SkyWheel({ degrees, phase, half = false, lit = [], label, svgRef }) {
	const id = useId()
	const hasHorizon = degrees.Ascendant !== undefined
	const rising = degrees.Ascendant ?? 0
	const bodies = useMemo(() => placeBodies(degrees, rising, half, hasHorizon), [degrees, rising, half, hasHorizon])
	const view = half ? '-101 -101 202 101' : hasHorizon ? '-122 -104 244 208' : '-104 -104 208 208'

	return (
		<svg ref={svgRef} className={`wheel${half ? ' wheel-half' : ''}`} viewBox={view} role="img" aria-label={label}>
			<defs>
				<clipPath id={`${id}up`}>
					<rect x="-130" y="-130" width="260" height="130" />
				</clipPath>
				<clipPath id={`${id}down`}>
					<rect x="-130" y="0" width="260" height="130" />
				</clipPath>
				{SIGNS.map((s, i) => {
					// Text in the lower half runs the other way round so it is never upside down.
					const mid = norm(180 + i * 30 + 15 - rising)
					const flip = mid > 180
					const from = mid + (flip ? -15 : 15)
					const to = mid + (flip ? 15 : -15)
					const r = flip ? 95.2 : 90
					return <path key={s.name} id={`${id}s${i}`} d={`M${xy(from, r)}A${r},${r} 0 0 ${flip ? 0 : 1} ${xy(to, r)}`} />
				})}
			</defs>

			{!half && (
				<>
					<g clipPath={hasHorizon ? `url(#${id}up)` : undefined}>
						<circle r={RING} className="band-4" />
						<circle r={41} className="band-5" />
					</g>
					{hasHorizon && (
						<g clipPath={`url(#${id}down)`}>
							<circle r={RING} className="under-1" />
							<circle r={41} className="under-2" />
						</g>
					)}
				</>
			)}

			{!half && hasHorizon && (
				<g className="horizon">
					<path d="M-122,0H122" />
					<text x="-120" y="-3">East</text>
					<text x="120" y="-3" textAnchor="end">West</text>
				</g>
			)}

			<g className="signs">
				{SIGNS.map((s, i) => {
					const from = 180 + i * 30 - rising
					return (
						<g key={s.name}>
							<path d={wedge(from, from + 30, RIM, RING)} className={i % 2 ? 'ring-a' : 'ring-b'} />
							<text className="ring-text">
								<textPath href={`#${id}s${i}`} startOffset="50%" textAnchor="middle">
									{s.name}
								</textPath>
							</text>
						</g>
					)
				})}
			</g>

			{bodies.map(({ id: body, exact, x, y }) => (
				<path key={body} d={`M${xy(exact, RING)}L${x.toFixed(2)},${y.toFixed(2)}`} className={`tick${exact < 180 || !hasHorizon ? '' : ' tick-below'}`} />
			))}

			{bodies.map(({ id: body, exact, x, y, side }) => {
				const up = exact < 180 || !hasHorizon
				const dim = lit.length > 0 && !lit.includes(body)
				return (
					<g key={body} className={`body${dim ? ' dim' : ''}${up ? '' : ' below'}`}>
						<g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(0.74)`}>
							<PlanetMark id={body} phase={phase} />
						</g>
						<text x={x.toFixed(2)} y={(side === 'below' ? y + LABEL_GAP + TEXT * 0.75 : y - LABEL_GAP).toFixed(2)} textAnchor="middle" className="body-text">
							{BODY[body].label}
						</text>
					</g>
				)
			})}
		</svg>
	)
}
