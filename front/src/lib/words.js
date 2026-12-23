export const plural = (n, one, many = `${one}s`) => `${n.toLocaleString('en')} ${n === 1 ? one : many}`

export function ago(date) {
	const seconds = (Date.now() - new Date(date)) / 1000
	if (seconds < 60) return 'just now'
	const steps = [
		[60, 'minute'],
		[3600, 'hour'],
		[86400, 'day'],
		[2629800, 'month'],
		[31557600, 'year'],
	]
	const [size, unit] = steps.filter(([s]) => seconds >= s).pop()
	return `${plural(Math.floor(seconds / size), unit)} ago`
}

export function clock(date) {
	return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(date)
}

export function dayAndClock(date) {
	return new Intl.DateTimeFormat(undefined, { weekday: 'long', hour: 'numeric', minute: '2-digit' }).format(date)
}

export const listOf = (items) => new Intl.ListFormat('en-GB', { type: 'conjunction' }).format(items)
