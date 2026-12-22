import React from 'react'
import { Link } from 'react-router-dom'
import SkyHeader from '../components/SkyHeader'
import Planet from '../components/Planet'

export default function NotFound({ title = 'Nothing rises here', children }) {
	return (
		<SkyHeader title={title} art={<Planet id="Ketu" size={88} />}>
			<p>{children || 'That page does not exist, or it has moved.'}</p>
			<Link className="button" to="/">Go home</Link>
		</SkyHeader>
	)
}
