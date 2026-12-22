import React, { useMemo } from 'react'
import { Link } from 'react-router-dom'
import Planet from './Planet'
import { chartAt, moonSign, nextMoonSign } from '../astro/ephemeris'
import { guessPlace } from '../astro/place'
import { circleSlug, circleTitle, houseOf } from '../astro/circles'
import { HOUSES } from '../astro/bodies'
import { dayAndClock } from '../lib/words'

/** The circle the Moon is passing through, open to everyone until it moves on. */
export default function Tonight({ me, linked = true }) {
	const now = useMemo(() => {
		const date = new Date()
		return { sign: moonSign(date), until: nextMoonSign(date), phase: chartAt(date, guessPlace()).moonPhase }
	}, [])
	const circle = { bodies: ['Moon'], sign: now.sign }
	const rising = me?.chart.signs.Ascendant
	const yours = me && me.chart.signs.Moon === now.sign && !me.chart.unsure.includes('Moon')

	return (
		<section className="tonight">
			<Planet id="Moon" size={96} phase={now.phase} />
			<div>
				<h2>{circleTitle(circle)} is open to everyone</h2>
				<p>
					The Moon stays there until {dayAndClock(now.until)}. Until then anyone can post in this circle, whatever their chart.
					{yours && ' It is your own Moon sign, so this one is your home ground.'}
					{!yours && rising && ` For you it is crossing the house of ${HOUSES[houseOf(now.sign, rising) - 1]}.`}
				</p>
				{linked && <Link className="button" to={`/circles/${circleSlug(circle)}`}>Go to the open circle</Link>}
			</div>
		</section>
	)
}
