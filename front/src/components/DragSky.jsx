import React, { useEffect, useMemo, useRef, useState } from 'react'
import SkyWheel from './SkyWheel'
import { chartAt, skyLight } from '../astro/ephemeris'
import { guessPlace } from '../astro/place'
import { clock } from '../lib/words'

const MINUTE = 60000
const midnight = () => new Date().setHours(0, 0, 0, 0)
const minutesNow = () => Math.floor((Date.now() - midnight()) / MINUTE)

const OPENING_TURN = 180
const stillness = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Today's real sky over the visitor's time zone. The slider is the horizon: drag it and the day turns. */
export default function DragSky({ onLight, children }) {
	const place = useMemo(guessPlace, [])
	const [minutes, setMinutes] = useState(() => minutesNow() - (stillness() ? 0 : OPENING_TURN))
	const moved = useRef(false)

	// Opens with one slow turn from three hours ago to now.
	useEffect(() => {
		if (stillness()) return
		const target = minutesNow()
		const start = performance.now()
		let frame
		const step = (t) => {
			if (moved.current) return
			const k = Math.min(1, (t - start) / 1800)
			setMinutes(Math.round(target - OPENING_TURN * (1 - k) ** 3))
			if (k < 1) frame = requestAnimationFrame(step)
		}
		frame = requestAnimationFrame(step)
		return () => cancelAnimationFrame(frame)
	}, [])

	const date = new Date(midnight() + minutes * MINUTE)
	const sky = chartAt(date, place)
	const light = skyLight(date, place)
	const isNow = Math.abs(minutes - minutesNow()) < 2
	useEffect(() => {
		if (moved.current) onLight(light)
	}, [light, onLight])

	return (
		<div className="scene">
			<div className="scene-words">{children}</div>
			<SkyWheel half degrees={sky.degrees} phase={sky.moonPhase} label="Where the planets are above the horizon right now" />
			<div className="scrub">
				<input
					type="range"
					min="0"
					max="1439"
					value={Math.min(1439, Math.max(0, minutes))}
					aria-label="Time of day"
					aria-valuetext={clock(date)}
					onChange={(e) => {
						moved.current = true
						setMinutes(Number(e.target.value))
					}}
				/>
				<p>
					<b>{clock(date)}</b> {isNow ? 'The sky over your time zone. Drag to turn it.' : 'The planets rise in the east, on the left.'}
				</p>
			</div>
		</div>
	)
}
