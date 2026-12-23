import { BODY } from '../astro/bodies'
import { norm } from '../astro/ephemeris'

export const RING = 85
const TRACKS = [73, 63, 53, 43, 32]
// Above the headline there is only room for one ring of planets.
const HALF_TRACKS = [74]

export const at = (angle, r) => {
	const a = (angle * Math.PI) / 180
	return [Math.cos(a) * r, -Math.sin(a) * r]
}

// Sizes in wheel units, a little generous so names never touch.
const DISC = 8
const DISC_DRAWN = 6.8
export const TEXT = 6.2
export const LABEL_GAP = 9

const labelBox = (id, x, y, side) => {
	const half = BODY[id].label.length * TEXT * 0.29 + 0.6
	const top = side === 'below' ? y + LABEL_GAP : y - LABEL_GAP - TEXT * 0.8
	return { left: x - half, right: x + half, top, bottom: top + TEXT * 0.8 }
}
const boxesTouch = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
const boxTouchesDisc = (box, { x, y }) =>
	Math.hypot(Math.max(box.left - x, 0, x - box.right), Math.max(box.top - y, 0, y - box.bottom)) < DISC

/** True when the line from one planet to the ring runs through another planet or its name. */
export const lineCrosses = (spot, other) => {
	const [fromX, fromY] = at(spot.exact, RING)
	for (let k = 0; k <= 1; k += 0.05) {
		const x = fromX + (spot.x - fromX) * k
		const y = fromY + (spot.y - fromY) * k
		const { left, right, top, bottom } = other.box
		if (Math.hypot(other.x - x, other.y - y) < DISC_DRAWN || (x > left && x < right && y > top && y < bottom)) return true
	}
	return false
}

/** A planet may be moved along the ring to make room, but never to the wrong side of the horizon. */
export const onTrueSide = ({ exact, y }) => (exact < 180 ? y <= 0 : y >= 0)

function isFree(spot, placed, hasHorizon) {
	const { box, x, y } = spot
	const corners = [[box.left, box.top], [box.right, box.top], [box.left, box.bottom], [box.right, box.bottom]]
	if (corners.some((c) => Math.hypot(...c) > RING - 1)) return false
	if (hasHorizon && (!onTrueSide(spot) || (box.top < 1.5 && box.bottom > -1.5))) return false
	return isApart(spot, placed)
}

export function isApart(spot, placed) {
	const { box, x, y } = spot
	return placed.every(
		(p) => Math.hypot(p.x - x, p.y - y) > 2 * DISC && !boxesTouch(p.box, box) && !boxTouchesDisc(p.box, spot) && !boxTouchesDisc(box, p),
	)
}

/**
 * Finds each planet a spot where its disc, name and line stay clear of everything else: the
 * outer track first, then further in, then a small nudge along it. The line to the ring always
 * marks the true position. Lines are the first thing to give way in a very crowded sky.
 */
export function placeBodies(degrees, rising, half, hasHorizon) {
	const bodies = Object.entries(degrees)
		.filter(([id]) => id !== 'Ascendant')
		.map(([id, lon]) => ({ id, exact: norm(180 + lon - rising) }))
		.sort((a, b) => a.exact - b.exact)
	// The half sky is redrawn on every step of a drag, and has one track, so one try is enough.
	if (half) return placeInOrder(bodies, HALF_TRACKS, ['below'], (spot, placed) => onTrueSide(spot) && isApart(spot, placed)).placed

	const free = (spot, placed) => isFree(spot, placed, hasHorizon)
	let best
	for (let start = 0; start < bodies.length; start++) {
		const turned = [...bodies.slice(start), ...bodies.slice(0, start)]
		for (const order of [turned, [...turned].reverse()]) {
			const result = placeInOrder(order, TRACKS, ['below', 'above'], free)
			if (!best || result.cost < best.cost) best = result
			if (best.cost === 0) return best.placed
		}
	}
	return best.placed
}

function placeInOrder(bodies, tracks, sides, isFreeAmong) {
	const placed = []
	let cost = 0
	const search = (body, reach, accept) => {
		for (let nudge = 0; nudge <= reach; nudge += 2)
			for (const angle of nudge ? [body.exact + nudge, body.exact - nudge] : [body.exact])
				for (const r of tracks)
					for (const side of sides) {
						const [x, y] = at(angle, r)
						const spot = { ...body, x, y, side, box: labelBox(body.id, x, y, side) }
						if (accept(spot)) return spot
					}
	}
	const free = (spot) => isFreeAmong(spot, placed)
	const clear = (spot) => free(spot) && placed.every((p) => !lineCrosses(spot, p) && !lineCrosses(p, spot))
	for (const body of bodies) {
		let spot = search(body, 26, clear)
		if (!spot) {
			cost += 1
			spot = search(body, 36, free)
		}
		if (!spot) {
			cost += 100
			spot = search(body, 0, () => true)
		}
		placed.push(spot)
	}
	return { placed, cost }
}
