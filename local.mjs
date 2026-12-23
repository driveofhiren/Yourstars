// Runs the whole project on your computer:  node local.mjs
// Installs what is missing, then starts the API (sample data) and the website. Ctrl+C stops both.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))
const [major, minor] = process.versions.node.split('.').map(Number)
if (major < 20 || (major === 20 && minor < 19)) {
	console.error(`This needs Node 20.19 or newer. You have ${process.versions.node}. Get it from https://nodejs.org`)
	process.exit(1)
}

// One package from each folder that only the current version uses, so an old install is noticed.
for (const [folder, needed] of [['server', 'mongodb-memory-server-core'], ['front', 'astronomy-engine']]) {
	if (existsSync(join(root, folder, 'node_modules', needed))) continue
	console.log(`Installing ${folder}`)
	const { status } = spawnSync('npm install --no-audit --no-fund', { cwd: join(root, folder), stdio: 'inherit', shell: true })
	if (status !== 0) process.exit(status ?? 1)
}

const running = []
let stopping = false
function stop(code = 0) {
	if (stopping) return
	stopping = true
	for (const child of running) child.kill()
	process.exitCode = code
}
function start(folder, args, env = {}) {
	const child = spawn(process.execPath, args, { cwd: join(root, folder), stdio: 'inherit', env: { ...process.env, ...env } })
	child.on('exit', (code) => stop(code ?? 0))
	running.push(child)
}

start('server', ['scripts/local.js'])
start('front', ['node_modules/vite/bin/vite.js', '--open'], { VITE_API_URL: 'http://localhost:3333' })
process.on('SIGINT', () => stop())
process.on('SIGTERM', () => stop())
