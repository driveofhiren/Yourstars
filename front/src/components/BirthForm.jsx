import React, { useId, useState } from 'react'
import PlacePicker from './PlacePicker'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

function problems({ name, day, month, year, time, noTime, place }) {
	const out = {}
	const now = new Date()
	const d = Number(day)
	const m = Number(month)
	const y = Number(year)
	const date = new Date(Date.UTC(y, m - 1, d))
	if (!name.trim()) out.name = 'Add the name people should see'
	if (!day || !month || !year) out.date = 'Add the day, month and year'
	else if (!d || !m || !y || date.getUTCDate() !== d || date.getUTCMonth() !== m - 1) out.date = 'That date does not exist'
	else if (y < 1900 || date > now) out.date = `Use a year from 1900 to ${now.getFullYear()}`
	if (!noTime && !time) out.time = 'Add a time, or tick “I don’t know it”'
	if (!place) out.place = 'Pick a place from the list'
	return out
}

export default function BirthForm({ initial, defaultName = '', submitLabel, onSubmit, compact = false }) {
	const id = useId()
	const [form, setForm] = useState(() => ({
		name: initial?.name || defaultName,
		day: initial?.birth.day ?? '',
		month: initial?.birth.month ?? '',
		year: initial?.birth.year ?? '',
		time: initial?.birth.time ?? '',
		noTime: initial ? !initial.birth.time : false,
		// Charts from the first version have no place name or time zone, so it is asked again.
		place: initial?.birth.place.zone ? initial.birth.place : null,
	}))
	const [errors, setErrors] = useState({})
	const [failure, setFailure] = useState('')
	const [busy, setBusy] = useState(false)

	const set = (key) => (e) => {
		const value = e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e
		setForm((f) => ({ ...f, [key]: value }))
		const field = ['day', 'month', 'year'].includes(key) ? 'date' : key === 'noTime' ? 'time' : key
		setErrors((old) => ({ ...old, [field]: undefined }))
	}

	const submit = async (e) => {
		e.preventDefault()
		const found = problems(form)
		setErrors(found)
		setFailure('')
		const first = Object.keys(found)[0]
		if (first) return document.getElementById(`${id}-${first}`)?.focus()
		setBusy(true)
		try {
			await onSubmit({
				name: form.name.trim(),
				birth: {
					year: Number(form.year),
					month: Number(form.month),
					day: Number(form.day),
					time: form.noTime ? null : form.time,
					place: form.place,
				},
			})
		} catch (err) {
			setFailure(err.message)
			setBusy(false)
		}
	}

	const field = (key) => ({
		id: `${id}-${key}`,
		'aria-invalid': errors[key] ? true : undefined,
		'aria-describedby': errors[key] ? `${id}-${key}-error` : undefined,
	})
	const error = (key) =>
		errors[key] && (
			<p className="field-error" id={`${id}-${key}-error`}>
				{errors[key]}
			</p>
		)

	return (
		<form className={`birth${compact ? ' birth-compact' : ''}`} onSubmit={submit} noValidate>
			<div className="field field-name">
				<label htmlFor={`${id}-name`}>First name</label>
				<input {...field('name')} type="text" maxLength={40} autoComplete="given-name" value={form.name} onChange={set('name')} />
				{error('name')}
			</div>
			<fieldset className="field field-date">
				<legend>Born on</legend>
				<div className="date-parts">
					<input {...field('date')} aria-label="Day" type="text" inputMode="numeric" maxLength={2} placeholder="Day" autoComplete="bday-day" value={form.day} onChange={set('day')} />
					<select aria-label="Month" autoComplete="bday-month" value={form.month} onChange={set('month')} data-empty={!form.month || undefined}>
						<option value="" disabled>Month</option>
						{MONTHS.map((m, i) => (
							<option key={m} value={i + 1}>{m}</option>
						))}
					</select>
					<input aria-label="Year" type="text" inputMode="numeric" maxLength={4} placeholder="Year" autoComplete="bday-year" value={form.year} onChange={set('year')} />
				</div>
				{error('date')}
			</fieldset>
			<div className="field field-time">
				<label htmlFor={`${id}-time`}>At</label>
				<input {...field('time')} type="time" value={form.noTime ? '' : form.time} disabled={form.noTime} onChange={set('time')} />
				<label className="check">
					<input type="checkbox" checked={form.noTime} onChange={set('noTime')} />
					I don’t know it
				</label>
				{error('time')}
			</div>
			<div className="field field-place">
				<label htmlFor={`${id}-place`}>In</label>
				<PlacePicker inputId={`${id}-place`} value={form.place} onChange={set('place')} invalid={Boolean(errors.place)} describedBy={errors.place ? `${id}-place-error` : undefined} />
				{error('place')}
			</div>
			<div className="field-submit">
				<button className="button" disabled={busy}>{submitLabel}</button>
			</div>
			{failure && <p className="field-error" role="alert">{failure}</p>}
		</form>
	)
}
