import React from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useSession } from '../lib/session'

const ICONS = {
	sky: 'M3 16h18M6 16a6 6 0 0 1 12 0M12 4v3M4.6 8.6l2 1.6M19.4 8.6l-2 1.6',
	circles: 'M9 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM15 20a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z',
	compare: 'M12 4v16M5 8h4M5 12h4M5 16h4M15 8h4M15 12h4M15 16h4',
	you: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0',
}
const LINKS = [
	['sky', '/sky', 'Your sky'],
	['circles', '/circles', 'Circles'],
	['compare', '/compare', 'Compare'],
	['you', '/you', 'You'],
]

export const Mark = () => (
	<svg className="mark" viewBox="0 0 32 20" aria-hidden="true">
		<path d="M2,17A14,14 0 0 1 30,17Z" fill="var(--sky-3)" />
		<path d="M7.5,17A8.5,8.5 0 0 1 24.5,17Z" fill="var(--sky-5)" />
		<circle cx="24" cy="7" r="3" fill="#ffc72c" stroke="#1a1230" />
		<path d="M0,18H32" stroke="currentColor" strokeWidth="2" />
	</svg>
)

export default function Nav() {
	const { me } = useSession()
	return (
		<>
			<header className="nav">
				<Link to="/" className="brand" aria-label="YourStars home">
					<Mark />
					YourStars
				</Link>
				{me && (
					<nav aria-label="Main">
						{LINKS.map(([key, to, label]) => (
							<NavLink key={key} to={to}>{label}</NavLink>
						))}
					</nav>
				)}
				{!me && <a className="nav-cta" href="/#start">See my sky</a>}
			</header>
			{me && (
				<nav className="tabs" aria-label="Main, bottom bar">
					{LINKS.map(([key, to, label]) => (
						<NavLink key={key} to={to}>
							<svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[key]} /></svg>
							{label}
						</NavLink>
					))}
				</nav>
			)}
		</>
	)
}
