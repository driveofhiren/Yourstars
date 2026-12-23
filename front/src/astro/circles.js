// A circle is a room for one placement: one or more bodies in one sign.
// Nobody creates circles by hand; they follow from people's charts.
import { BODIES, BODY, BODY_BY_SLUG, BODY_IDS, SIGNS, signName } from './bodies'

const SIGN_BY_SLUG = Object.fromEntries(SIGNS.map((s, i) => [s.name.toLowerCase(), i + 1]))
const inOrder = (ids) => BODY_IDS.filter((id) => ids.includes(id))

export const circleSlug = ({ bodies, sign }) =>
	`${inOrder(bodies).map((id) => BODY[id].slug).join('-')}-in-${signName(sign).toLowerCase()}`

export function parseCircle(slug = '') {
	const match = /^([a-z-]+)-in-([a-z]+)$/.exec(slug)
	if (!match) return null
	const bodies = match[1].split('-').map((s) => BODY_BY_SLUG[s]?.id)
	const sign = SIGN_BY_SLUG[match[2]]
	if (!sign || bodies.some((b) => !b) || new Set(bodies).size !== bodies.length) return null
	return { bodies: inOrder(bodies), sign }
}

/** "Moon in Scorpio", "Mars + Venus in Leo", "Scorpio rising" */
export function circleTitle({ bodies, sign }) {
	if (bodies.length === 1 && bodies[0] === 'Ascendant') return `${signName(sign)} rising`
	return `${inOrder(bodies).map((id) => BODY[id].label).join(' + ')} in ${signName(sign)}`
}

export const holdsCircle = (signs, { bodies, sign }) => bodies.every((id) => signs[id] === sign)

/** Every circle a chart belongs to, most personal first. */
export function circlesOf({ signs, unsure = [] }) {
	const sure = BODIES.map((b) => b.id).filter((id) => signs[id] && !unsure.includes(id))
	const bySign = {}
	for (const id of sure) (bySign[signs[id]] ||= []).push(id)

	const core = ['Ascendant', 'Sun', 'Moon'].filter((id) => sure.includes(id))
	const groups = Object.entries(bySign)
		.filter(([, bodies]) => bodies.length > 1)
		.map(([sign, bodies]) => ({ kind: 'group', bodies, sign: Number(sign) }))
		.sort((a, b) => b.bodies.length - a.bodies.length)

	const single = (id, kind) => ({ kind, bodies: [id], sign: signs[id] })
	return [
		...groups,
		...core.map((id) => single(id, 'core')),
		...sure.filter((id) => !core.includes(id)).map((id) => single(id, 'single')),
	].map((c) => ({ ...c, slug: circleSlug(c), title: circleTitle(c) }))
}

// 1 for the sign itself, counting forward, as whole-sign houses do.
export const houseOf = (sign, rising) => ((sign - rising + 12) % 12) + 1
