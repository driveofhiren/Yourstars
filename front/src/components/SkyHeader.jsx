import React from 'react'

/** Top of every inner page: flat sky, with a glow on the horizon that holds the page's planets. */
export default function SkyHeader({ title, children, art, back }) {
	return (
		<header className="sky-header">
			<div className="sky-header-text">
				{back}
				<h1>{title}</h1>
				{children}
			</div>
			<div className="glow" aria-hidden="true">
				<span className="glow-art">{art}</span>
			</div>
		</header>
	)
}
