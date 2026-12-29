// VS Code terminals can open with a lowercase drive ("c:\"), which makes Vitest load itself
// twice and crash. Start it from the uppercase spelling.
import { spawnSync } from 'node:child_process'
import path from 'node:path'

const root = process.cwd().replace(/^[a-z]:/, (drive) => drive.toUpperCase())
const vitest = path.join(root, 'node_modules', 'vitest', 'vitest.mjs')
const { status } = spawnSync(process.execPath, [vitest, 'run', ...process.argv.slice(2)], { cwd: root, stdio: 'inherit' })
process.exit(status ?? 1)
