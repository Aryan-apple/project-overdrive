// Check relative Markdown links and images in the tracked tree.
// Any missing target fails the check.
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist'])
function walk(dir, out) {
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    if (entry.name.startsWith('.') && entry.name !== '.github') continue
    if (SKIP_DIRS.has(entry.name)) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, out)
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) out.push(full)
  }
}
function stripCode(text) {
  return text
    .replace(/```[\s\S]*?```/g, '')
    .replace(/~~~[\s\S]*?~~~/g, '')
    .replace(/`[^`\n]*`/g, '')
}
function parseTarget(raw) {
  let target = raw.trim()
  if (target.startsWith('<')) {
    const end = target.indexOf('>')
    return end > 0 ? target.slice(1, end) : target
  }
  // Drop an optional Markdown title: (path "title").
  target = target.split(/\s+(?=["'(])/)[0]
  return target.trim()
}

function trackedMarkdown() {
  // In a git checkout, check only tracked files so local untracked work is
  // not judged. In an exported archive there is no .git, so walk the tree.
  if (!fs.existsSync(path.join(root, '.git'))) return null
  try {
    return execFileSync('git', ['ls-files', '-z'], {cwd: root, encoding: 'utf8'})
      .split('\0')
      .filter(f => f && f.toLowerCase().endsWith('.md'))
      .map(f => path.join(root, f))
  } catch {
    return null
  }
}

const tracked = trackedMarkdown()
const files = tracked ?? []
if (!tracked) walk(root, files)
files.sort()

let total = 0
const missing = []
for (const file of files) {
  const rel = path.relative(root, file).replace(/\\/g, '/')
  const text = stripCode(fs.readFileSync(file, 'utf8'))
  for (const match of text.matchAll(/!?\[[^\]\n]*\]\(([^)\n]+)\)/g)) {
    const target = parseTarget(match[1])
    if (!target || target.startsWith('#')) continue
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(target)) continue
    const pathPart = target.split('#')[0].split('?')[0]
    if (!pathPart) continue
    total++
    let decoded = pathPart
    try { decoded = decodeURIComponent(pathPart) } catch {}
    const resolved = decoded.startsWith('/')
      ? path.resolve(root, decoded.slice(1))
      : path.resolve(path.dirname(file), decoded)
    if (!fs.existsSync(resolved)) missing.push({file: rel, target})
  }
}

console.log(`Relative links checked: ${total} in ${files.length} Markdown files.`)
console.log(`Missing targets: ${missing.length}.`)
if (missing.length) {
  console.error('Broken relative links:')
  for (const m of missing) console.error(`  ${m.file} -> ${m.target}`)
  process.exit(1)
}
console.log('OK: every relative link target exists.')
