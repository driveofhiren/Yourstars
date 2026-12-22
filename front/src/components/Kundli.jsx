import React from 'react'
import { BODY_IDS } from '../astro/bodies'

// North Indian layout: houses stay put, first house at the top centre, counting anticlockwise.
const CENTRES = [
	[50, 26], [25, 11], [11, 25], [26, 50], [11, 75], [25, 89],
	[50, 74], [75, 89], [89, 75], [74, 50], [89, 25], [75, 11],
]
const NUMBERS = [
	[50, 45], [25, 21.5], [21.5, 25], [45, 50], [21.5, 75], [25, 78.5],
	[50, 55], [75, 78.5], [78.5, 75], [55, 50], [78.5, 25], [75, 21.5],
]
const SHORT = { Sun: 'Su', Moon: 'Mo', Mars: 'Ma', Mercury: 'Me', Jupiter: 'Ju', Venus: 'Ve', Saturn: 'Sa', Rahu: 'Ra', Ketu: 'Ke' }

export default function Kundli({ signs }) {
	const rising = signs.Ascendant
	return (
		<svg className="kundli" viewBox="0 0 100 100" role="img" aria-label="Your chart in the North Indian kundli layout">
			<path d="M1,1H99V99H1ZM1,1L99,99M99,1L1,99M50,1L99,50L50,99L1,50Z" />
			{CENTRES.map(([x, y], house) => {
				const sign = ((rising - 1 + house) % 12) + 1
				const here = BODY_IDS.filter((id) => id !== 'Ascendant' && signs[id] === sign).map((id) => SHORT[id])
				const lines = []
				const perLine = [0, 3, 6, 9].includes(house) ? 3 : 2
				for (let i = 0; i < here.length; i += perLine) lines.push(here.slice(i, i + perLine).join(' '))
				return (
					<g key={house}>
						<text x={NUMBERS[house][0]} y={NUMBERS[house][1] + 1.2} className="kundli-sign">{sign}</text>
						{lines.map((line, i) => (
							<text key={line} x={x} y={y + 2 + (i - (lines.length - 1) / 2) * 6}>{line}</text>
						))}
					</g>
				)
			})}
		</svg>
	)
}
