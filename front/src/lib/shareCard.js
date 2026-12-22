import displayFont from '@fontsource/rozha-one/files/rozha-one-latin-400-normal.woff2?url'
import textFont from '@fontsource-variable/anek-latin/files/anek-latin-latin-wght-normal.woff2?url'

const W = 1080
const H = 1350

const asDataUrl = async (url) => {
	const blob = await (await fetch(url)).blob()
	return new Promise((resolve, reject) => {
		const reader = new FileReader()
		reader.onload = () => resolve(reader.result)
		reader.onerror = reject
		reader.readAsDataURL(blob)
	})
}

const escape = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

function wrap(text, max) {
	const lines = ['']
	for (const word of text.split(' ')) {
		const last = lines.length - 1
		if (lines[last] && `${lines[last]} ${word}`.length > max) lines.push(word)
		else lines[last] = `${lines[last]} ${word}`.trim()
	}
	return lines
}

// Styles from the page do not reach an exported image, so each shape takes its own with it.
function frozen(svg) {
	const copy = svg.cloneNode(true)
	const from = svg.querySelectorAll('*')
	copy.querySelectorAll('*').forEach((node, i) => {
		const style = getComputedStyle(from[i])
		for (const prop of ['fill', 'stroke', 'stroke-width', 'opacity', 'font-size', 'font-weight', 'font-family']) {
			node.style.setProperty(prop, style.getPropertyValue(prop))
		}
		node.removeAttribute('class')
	})
	return copy
}

async function draw({ svg, headline, line }) {
	const [display, text] = await Promise.all([asDataUrl(displayFont), asDataUrl(textFont)])
	const css = getComputedStyle(document.documentElement)
	const color = (name) => css.getPropertyValue(name).trim()
	const wheel = frozen(svg)
	const size = 940
	wheel.setAttribute('x', (W - size) / 2)
	wheel.setAttribute('y', 330)
	wheel.setAttribute('width', size)
	wheel.setAttribute('height', size * (208 / 244))

	const short = wrap(headline, 13)
	const title = short.length <= 2 ? short : wrap(headline, 20).slice(0, 3)
	const titleSize = short.length <= 2 ? 124 : 80
	const source = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
		<style>
			@font-face{font-family:'Rozha One';src:url(${display})}
			@font-face{font-family:'Anek Latin Variable';src:url(${text});font-weight:100 800}
			.t{font:${titleSize}px 'Rozha One'}.l{font:600 40px 'Anek Latin Variable'}.u{font:500 32px 'Anek Latin Variable'}
		</style>
		<rect width="${W}" height="${H}" fill="${color('--zenith-flat')}"/>
		<rect y="731" width="${W}" height="${H - 731}" fill="${color('--ground-flat')}"/>
		${title.map((t, i) => `<text class="t" x="70" y="${70 + titleSize * 0.8 + i * titleSize * 0.96}" fill="${color('--zenith-ink')}">${escape(t)}</text>`).join('')}
		${new XMLSerializer().serializeToString(wheel)}
		${wrap(line, 46).slice(0, 2).map((t, i) => `<text class="l" x="70" y="${1212 + i * 48}" fill="${color('--ink')}">${escape(t)}</text>`).join('')}
		<text class="u" x="${W - 70}" y="${H - 44}" text-anchor="end" fill="${color('--ink')}">yourstars.vercel.app</text>
	</svg>`

	const image = new Image()
	image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`
	await image.decode()
	const canvas = document.createElement('canvas')
	canvas.width = W
	canvas.height = H
	const context = canvas.getContext('2d')
	context.drawImage(image, 0, 0)
	// Safari can paint the first pass before its fonts are ready.
	await new Promise((r) => setTimeout(r, 120))
	context.drawImage(image, 0, 0)
	return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No image'))), 'image/png'))
}

/** Shares the picture where the device can, otherwise saves it. Returns what happened, in words. */
export async function shareCard(parts) {
	const file = new File([await draw(parts)], 'my-sky.png', { type: 'image/png' })
	if (navigator.canShare?.({ files: [file] })) {
		try {
			await navigator.share({ files: [file], text: 'The sky I was born under. What’s yours? https://yourstars.vercel.app' })
			return 'Shared.'
		} catch (err) {
			if (err.name === 'AbortError') return ''
		}
	}
	const link = document.createElement('a')
	link.href = URL.createObjectURL(file)
	link.download = file.name
	link.click()
	setTimeout(() => URL.revokeObjectURL(link.href), 10000)
	return 'Saved to your downloads as my-sky.png.'
}
