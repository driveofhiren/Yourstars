import React, { useEffect, useId, useRef, useState } from 'react'
import { loadCities, searchCities } from '../astro/place'

/** Type-ahead over the offline list of places. */
export default function PlacePicker({ value, onChange, invalid, describedBy, inputId }) {
	const listId = useId()
	const [text, setText] = useState(value?.name || '')
	const [cities, setCities] = useState(null)
	const [failed, setFailed] = useState(false)
	const [open, setOpen] = useState(false)
	const [active, setActive] = useState(0)
	const touched = useRef(false)

	useEffect(() => {
		if (!touched.current && value?.name) setText(value.name)
	}, [value])

	const load = () => {
		setFailed(false)
		loadCities().then(setCities).catch(() => setFailed(true))
	}
	const found = cities && open ? searchCities(cities, text) : []
	const searching = open && text.trim().length >= 2 && value?.name !== text

	const choose = (city) => {
		setText(city.name)
		setOpen(false)
		onChange({ name: city.name, lat: city.lat, lng: city.lng, zone: city.zone })
	}

	const onKeyDown = (e) => {
		if (e.key === 'Escape') return setOpen(false)
		if (!found.length) return
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault()
			setActive((i) => (i + (e.key === 'ArrowDown' ? 1 : found.length - 1)) % found.length)
		} else if (e.key === 'Enter') {
			e.preventDefault()
			choose(found[active] || found[0])
		}
	}

	return (
		<div className="picker">
			<input
				id={inputId}
				type="text"
				role="combobox"
				autoComplete="off"
				aria-expanded={found.length > 0}
				aria-controls={listId}
				aria-activedescendant={found[active] ? `${listId}-${active}` : undefined}
				aria-invalid={invalid || undefined}
				aria-describedby={describedBy}
				placeholder="Town or city"
				value={text}
				onFocus={load}
				onChange={(e) => {
					touched.current = true
					setText(e.target.value)
					setOpen(true)
					setActive(0)
					if (value) onChange(null)
				}}
				onKeyDown={onKeyDown}
				onBlur={() => setOpen(false)}
			/>
			{searching && (
				<ul id={listId} role="listbox" aria-label="Places">
					{found.map((city, i) => (
						<li
							key={`${city.name}${city.lat}${city.lng}`}
							id={`${listId}-${i}`}
							role="option"
							aria-selected={i === active}
							// Fires before the input loses focus, so the list is still there.
							onPointerDown={(e) => {
								e.preventDefault()
								choose(city)
							}}
						>
							{city.name}
						</li>
					))}
					{!found.length && (
						<li className="picker-note" role="presentation">
							{failed
								? 'The list of places did not load. Check your connection and tap here again.'
								: cities
									? 'Not on the list. The nearest larger town works: 50 km changes almost nothing.'
									: 'Loading places'}
						</li>
					)}
				</ul>
			)}
		</div>
	)
}
