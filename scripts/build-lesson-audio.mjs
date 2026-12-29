/**
 * Puts lesson audio into the site: copies the clips to public/audio/lessons/NN/
 * and writes src/data/lesson-audio.json, which the lesson page reads.
 *
 *   node scripts/build-lesson-audio.mjs --items <items.json> --clips <folder> --approved <ids.json>
 *   node scripts/build-lesson-audio.mjs --items <items.json> --clips <folder> --test
 *
 * --items     the clip list, reviews/lesson-audio-from-video-2026-12-21/items.json
 * --clips     the folder that list's "file" paths start from
 * --approved  a JSON list of clip ids Andrew has listened to and kept
 * --test      every clip, heard or not. For a test copy only: never commit or deploy the result.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { values: opt } = parseArgs({ options: { items: { type: 'string' }, clips: { type: 'string' }, approved: { type: 'string' }, test: { type: 'boolean' } } })
if (!opt.items || !opt.clips || Boolean(opt.approved) === Boolean(opt.test)) {
  console.error('Give --items and --clips, and either --approved <ids.json> or --test.')
  process.exit(1)
}

const read = file => JSON.parse(fs.readFileSync(file, 'utf8'))
const cut = read(opt.items).items.filter(item => item.file)
const approved = opt.test ? null : new Set(read(opt.approved))
const unknown = [...(approved || [])].filter(id => !cut.some(item => item.id === id))
if (unknown.length) throw new Error(`No clip for approved id: ${unknown.join(', ')}`)

const use = cut.filter(item => !approved || approved.has(item.id))
const missing = use.filter(item => !fs.existsSync(path.join(opt.clips, item.file)))
if (!use.length || missing.length) throw new Error(`${use.length} clips chosen, ${missing.length} not in the clips folder: ${missing.slice(0, 5).map(item => item.file).join(', ')}`)

const out = path.join(app, 'public/audio/lessons')
fs.rmSync(out, { recursive: true, force: true })
const list = {}
// Every clip by its exact words, accents included, so a lesson can play a word another lesson recorded.
const shared = {}
const exact = text => text.toLowerCase().normalize('NFC').replace(/[ʻ‘’`]/g, "'").replace(/[^\p{L}\p{N}_'?]+/gu, ' ').replaceAll('?', ' ? ').trim().replace(/\s+/g, ' ')
for (const item of [...use].sort((a, b) => a.lesson - b.lesson)) {
  const folder = path.join(out, String(item.lesson).padStart(2, '0'))
  fs.mkdirSync(folder, { recursive: true })
  fs.copyFileSync(path.join(opt.clips, item.file), path.join(folder, `${item.id}.mp3`))
  // "na#that" marks a second meaning of a word in the clip list. The page only knows the word.
  const key = item.key.split('#')[0]
  const keys = (list[item.lesson] ??= {})
  if (keys[key]) throw new Error(`Lesson ${item.lesson} has two clips for "${key}": ${keys[key]} and ${item.id}`)
  keys[key] = item.id
  shared[exact(item.text)] ??= [item.lesson, item.id]
}
fs.writeFileSync(path.join(app, 'src/data/lesson-audio.json'), `${JSON.stringify({ ...list, shared }, null, 1)}\n`)
console.log(`${use.length} clips: ${Object.entries(list).map(([n, keys]) => `Lesson ${n} ${Object.keys(keys).length}`).join(', ')}${opt.test ? '. TEST COPY, do not deploy.' : ''}`)
