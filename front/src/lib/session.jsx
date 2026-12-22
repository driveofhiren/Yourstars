import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { chartOf, skyLight } from '../astro/ephemeris'
import { guessPlace } from '../astro/place'

const Session = createContext(null)
export const useSession = () => useContext(Session)

const KEY = 'yourstars.birth'
const PREF = 'yourstars.light'

function readSaved() {
	try {
		const saved = JSON.parse(localStorage.getItem(KEY))
		return saved?.birth ? saved : null
	} catch {
		return null
	}
}

const withChart = ({ name, birth, visible = true }) => ({ name, birth, visible, chart: chartOf(birth) })

// Only placements we are sure of are shared with the server.
const surePlacements = ({ signs, unsure }) =>
	Object.fromEntries(Object.entries(signs).filter(([id]) => !unsure.includes(id)))

export function SessionProvider({ children }) {
	const [me, setMe] = useState(() => {
		try {
			const saved = readSaved()
			return saved && withChart(saved)
		} catch {
			return null
		}
	})
	// 'checking' until Firebase says whether someone is signed in.
	const [status, setStatus] = useState('checking')
	const [user, setUser] = useState(null)
	const [syncError, setSyncError] = useState('')
	const [lightPref, setLightPref] = useState(() => localStorage.getItem(PREF) || 'birth')
	const [preview, setPreview] = useState(null)
	const latest = useRef(me)
	latest.current = me

	const keep = useCallback((person) => {
		const next = person && withChart(person)
		setMe(next)
		if (next) localStorage.setItem(KEY, JSON.stringify({ name: next.name, birth: next.birth, visible: next.visible }))
		else localStorage.removeItem(KEY)
		return next
	}, [])

	const upload = useCallback(async (person) => {
		const { put } = await import('./api')
		await put('/me', {
			name: person.name,
			visible: person.visible,
			birth: person.birth,
			placements: surePlacements(person.chart),
		})
	}, [])

	// A chart saved to the account wins over one typed in as a guest.
	const sync = useCallback(async () => {
		setSyncError('')
		try {
			const { get } = await import('./api')
			const { profile } = await get('/me')
			if (profile) keep(profile)
			else if (latest.current) await upload(latest.current)
			setStatus('in')
		} catch (err) {
			setSyncError(err.message)
			setStatus('stuck')
		}
	}, [keep, upload])

	useEffect(() => {
		let stop
		let gone = false
		let uid
		import('./firebase')
			.then(({ watchUser }) => {
				if (gone) return
				stop = watchUser((next) => {
					if (next?.uid === uid && uid) return
					uid = next?.uid
					setUser(next ? { name: next.displayName || '' } : null)
					if (next) sync()
					else setStatus('out')
				})
			})
			.catch(() => setStatus('out'))
		return () => {
			gone = true
			stop?.()
		}
	}, [sync])

	const light = preview || (lightPref === 'birth' && me?.chart.timeKnown ? me.chart.light : skyLight(new Date(), guessPlace()))
	useEffect(() => {
		const root = document.documentElement
		root.dataset.sky = light
		// Colours melt from one sky to the next, but not while the page is first drawn.
		requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('ready')))
		if (!preview) localStorage.setItem('yourstars.sky', light)
		const zenith = getComputedStyle(document.documentElement).getPropertyValue('--zenith-flat').trim()
		document.querySelector('meta[name=theme-color]')?.setAttribute('content', zenith)
	}, [light, preview])

	const value = useMemo(
		() => ({
			me,
			user,
			status,
			signedIn: status === 'in',
			syncError,
			retry: sync,
			light,
			lightPref,
			setPreview,
			setLightPref: (pref) => {
				localStorage.setItem(PREF, pref)
				setLightPref(pref)
			},
			async save(person) {
				const next = withChart(person)
				if (status === 'in') await upload(next)
				return keep(person)
			},
			async setVisible(visible) {
				const { patch } = await import('./api')
				await patch('/me', { visible })
				keep({ ...latest.current, visible })
			},
			async signIn() {
				const { signInWithGoogle } = await import('./firebase')
				await signInWithGoogle()
			},
			async signOut() {
				const { leave } = await import('./firebase')
				await leave()
				keep(null)
			},
			async forget() {
				if (status === 'in') {
					const { del } = await import('./api')
					await del('/me')
					const { leave } = await import('./firebase')
					await leave()
				}
				keep(null)
			},
		}),
		[me, user, status, syncError, sync, light, lightPref, upload, keep],
	)

	return <Session.Provider value={value}>{children}</Session.Provider>
}
