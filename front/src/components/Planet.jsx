import React, { useId } from 'react'
import { BODY } from '../astro/bodies'

// Each planet is drawn in the colour the navagraha tradition gives it, as flat printed shapes.
// All art fits a circle of radius 10 around 0,0.
const INK = '#1a1230'

const rays = Array.from({ length: 24 }, (_, i) => {
	const a = (i * Math.PI) / 12
	const r = i % 2 ? 6.6 : 10
	return `${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`
}).join(' ')

function litMoon(phase) {
	const p = phase > 180 ? 360 - phase : phase
	const rx = (Math.abs(Math.cos((p * Math.PI) / 180)) * 8.2).toFixed(2)
	return `M0,-8.2A8.2,8.2 0 0 1 0,8.2A${rx},8.2 0 0 ${p < 90 ? 0 : 1} 0,-8.2`
}

const ART = {
	Ascendant: () => (
		<>
			<path d="M-7,3A7,7 0 0 1 7,3Z" fill="#ffd166" />
			<path d="M-10,3H10M0,-9V-6.4M-7.6,-5.6L-5.8,-3.8M7.6,-5.6L5.8,-3.8M-6,6.4H6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
		</>
	),
	Sun: () => (
		<>
			<polygon points={rays} fill="#ee4b2b" strokeLinejoin="round" />
			<circle r="5.6" fill="#ffc72c" />
		</>
	),
	Moon: ({ clip }) => (
		<>
			<circle r="8.2" fill="#54628c" />
			<g stroke="none" clipPath={clip}>
				<circle r="8.2" fill="#fbf5e6" />
				<g fill="#e4d7b8">
					<circle cx="-3" cy="-2.6" r="2.2" />
					<circle cx="3.2" cy="1.8" r="2.7" />
					<circle cx="-2.4" cy="4.2" r="1.3" />
					<circle cx="3" cy="-4.4" r="1.1" />
				</g>
			</g>
			<circle r="8.2" fill="none" />
		</>
	),
	Mars: ({ clip }) => (
		<>
			<circle r="7.6" fill="#d8371f" />
			<g clipPath={clip} stroke="none">
				<circle cx="4.5" cy="3.5" r="8" fill="#a72312" />
				<circle cx="1.5" cy="-1" r="8" fill="#d8371f" />
				<ellipse cy="-7.4" rx="4" ry="1.9" fill="#ffe3d6" />
			</g>
			<circle r="7.6" fill="none" />
		</>
	),
	Mercury: () => (
		<>
			<circle r="6.8" fill="#35a07a" />
			<circle cx="-2" cy="-1.8" r="1.8" fill="#247a5b" stroke="none" />
			<circle cx="2.4" cy="2" r="2.4" fill="#247a5b" stroke="none" />
			<circle cx="2.6" cy="-3.2" r="1" fill="#247a5b" stroke="none" />
		</>
	),
	Jupiter: ({ clip }) => (
		<>
			<circle r="9" fill="#f7b733" />
			<g clipPath={clip} stroke="none" fill="#d97c1e">
				<rect x="-10" y="-5" width="20" height="2.4" />
				<rect x="-10" y="-0.6" width="20" height="1.6" />
				<rect x="-10" y="3.6" width="20" height="2.6" />
				<ellipse cx="3.6" cy="2" rx="2.4" ry="1.5" fill="#c4421a" />
			</g>
			<circle r="9" fill="none" />
		</>
	),
	Venus: () => (
		<>
			<circle r="7.8" fill="#fff0f2" />
			<path d="M-6,-2.5C-3,-5 1,-0.5 6.4,-3M-6.8,2C-2,-0.5 1,4 6.6,1M-4,5.4C-1,3.4 1.6,6 4.4,4.8" fill="none" stroke="#ee8fa8" strokeWidth="1.5" strokeLinecap="round" />
		</>
	),
	Saturn: () => (
		<g transform="rotate(-18)">
			<path d="M-10,0A10,3 0 0 1 10,0" fill="none" stroke={INK} strokeWidth="2.6" />
			<circle r="6.2" fill="#3f6fc4" />
			<path d="M-10,0A10,3 0 0 0 10,0" fill="none" stroke={INK} strokeWidth="2.8" />
			<path d="M-10,0A10,3 0 0 0 10,0" fill="none" stroke="#f2d9a0" strokeWidth="1.3" />
		</g>
	),
	Rahu: () => (
		<>
			<circle r="8" fill="#ff7a3c" />
			<circle cx="1.8" cy="1" r="6.6" fill="#3c3557" />
		</>
	),
	Ketu: () => (
		<>
			<path d="M-2,-5.4L9.6,-8.4L3,-2.6L10,0.4L3,2.4L8.4,8.4L-2,5.4Z" fill="#c9b79c" strokeLinejoin="round" />
			<circle cx="-3" r="5.6" fill="#8b6f5c" />
		</>
	),
}

/** For use inside another SVG. */
export function PlanetMark({ id, phase }) {
	const key = useId()
	const Art = ART[id]
	const radius = id === 'Jupiter' ? 9 : 7.6
	return (
		<g stroke={INK} strokeWidth="0.9">
			<clipPath id={key}>
				{id === 'Moon' ? <path d={litMoon(phase ?? 100)} transform={phase > 180 ? 'scale(-1 1)' : undefined} /> : <circle r={radius} />}
			</clipPath>
			<Art phase={phase} clip={`url(#${key})`} />
		</g>
	)
}

export default function Planet({ id, size = 40, phase, label = false }) {
	return (
		<svg
			className="planet"
			width={size}
			height={size}
			viewBox="-11 -11 22 22"
			{...(label ? { role: 'img', 'aria-label': BODY[id].label } : { 'aria-hidden': true })}
		>
			<PlanetMark id={id} phase={phase} />
		</svg>
	)
}

/** Overlapping planets for a circle that holds several. */
export function PlanetGroup({ bodies, size = 40, phase }) {
	return (
		<span className="planet-group" style={{ '--size': `${size}px` }}>
			{bodies.map((id) => (
				<Planet key={id} id={id} size={size} phase={phase} />
			))}
		</span>
	)
}
