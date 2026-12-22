import { useCallback, useEffect, useRef, useState } from 'react'

/** Loads data when `key` changes. `reload` refreshes in place, keeping what is on screen. */
export function useLoad(key, load) {
	const [state, setState] = useState({ data: null, error: null, loading: Boolean(key) })
	const fn = useRef(load)
	fn.current = load
	const run = useRef(0)

	const reload = useCallback(async () => {
		const id = ++run.current
		try {
			const data = await fn.current()
			if (id === run.current) setState({ data, error: null, loading: false })
		} catch (error) {
			if (id === run.current) setState((s) => ({ data: s.data, error, loading: false }))
		}
	}, [])

	useEffect(() => {
		if (!key) {
			run.current++
			setState({ data: null, error: null, loading: false })
			return
		}
		setState({ data: null, error: null, loading: true })
		reload()
		return () => void run.current++
	}, [key, reload])

	return { ...state, reload }
}
