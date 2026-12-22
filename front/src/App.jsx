import React, { Suspense, lazy, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Nav from './components/Nav'
import Footer from './components/Footer'
import Home from './pages/Home'
import NotFound from './pages/NotFound'

const Sky = lazy(() => import('./pages/Sky'))
const Circles = lazy(() => import('./pages/Circles'))
const Circle = lazy(() => import('./pages/Circle'))
const Talk = lazy(() => import('./pages/Talk'))
const Compare = lazy(() => import('./pages/Compare'))
const You = lazy(() => import('./pages/You'))

export default function App() {
	const { pathname } = useLocation()
	useEffect(() => {
		// Braces matter: newer browsers return a promise here, which React would call as a cleanup.
		window.scrollTo(0, 0)
	}, [pathname])

	return (
		<>
			<a className="skip" href="#main">Skip to content</a>
			<Nav />
			<main id="main">
				<Suspense fallback={<div className="waiting" role="status">Loading</div>}>
					<Routes>
						<Route path="/" element={<Home />} />
						<Route path="/sky" element={<Sky />} />
						<Route path="/circles" element={<Circles />} />
						<Route path="/circles/:slug" element={<Circle />} />
						<Route path="/talk/:id" element={<Talk />} />
						<Route path="/compare" element={<Compare />} />
						<Route path="/with/:code" element={<Compare />} />
						<Route path="/you" element={<You />} />
						{/* Addresses from the first version */}
						<Route path="/fetch" element={<Navigate to="/you" replace />} />
						<Route path="/user" element={<Navigate to="/you" replace />} />
						<Route path="/chart" element={<Navigate to="/sky" replace />} />
						<Route path="/chatrooms" element={<Navigate to="/circles" replace />} />
						<Route path="/postForm" element={<Navigate to="/circles" replace />} />
						<Route path="*" element={<NotFound />} />
					</Routes>
				</Suspense>
			</main>
			<Footer />
		</>
	)
}
