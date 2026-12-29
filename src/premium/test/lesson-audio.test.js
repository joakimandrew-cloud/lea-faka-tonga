// Lesson audio: a listen button appears only beside Tongan text that has a clip, the key matches
// the one the clips were named by, and every listed clip is a file the site serves.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { cwd } from 'node:process'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer } from 'vite'

const app = cwd()
async function withServer(run) {
  const server = await createServer({ root: app, configFile: path.join(app, 'vite.config.js'), server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'silent' })
  try { return await run(server) } finally { await server.close() }
}

test('a phrase finds its own clip and never a different phrase', () => withServer(async server => {
  const { audioKey, clipFor, isExampleLine, splitPhrase } = await server.ssrLoadModule('/src/premium/lib/lesson-audio.js')
  assert.equal(audioKey("Té ke kai."), 'te ke kai')
  assert.equal(audioKey('ʻOkú ke kai.'), audioKey("'Okú ke kai."), 'both ways of writing the fakauʻa')
  assert.equal(audioKey('Ta hiva? ↗'), 'ta hiva ?', 'the intonation arrow is not part of the words')
  assert.notEqual(audioKey('Ta hiva?'), audioKey('Ta hiva.'), 'a question is not its statement')
  assert.notEqual(audioKey('mā'), audioKey('ma'), 'macrons count')
  const clips = { 2: { 'te ke kai': 'lesson02-001' } }
  assert.equal(clipFor(2, 'Té ke kai.', clips), '/audio/lessons/02/lesson02-001.mp3')
  for (const [lesson, text] of [[3, 'Té ke kai.'], [2, 'Té ke kai?'], [2, ''], [2, 'constructor'], [null, 'Té ke kai.']]) assert.equal(clipFor(lesson, text, clips), null)
  const shared = { ...clips, 6: { "'i": 'lesson06-005' }, 7: { ki: 'lesson07-001' }, shared: { "'i": [6, 'lesson06-005'], ki: [7, 'lesson07-001'], falé: [6, 'lesson06-050'] } }
  assert.equal(clipFor(7, 'ʻi', shared), '/audio/lessons/06/lesson06-005.mp3', 'a word recorded for another lesson')
  assert.equal(clipFor(7, 'falé', shared), '/audio/lessons/06/lesson06-050.mp3')
  for (const [lesson, text] of [[7, 'fale'], [7, 'constructor'], [8, 'ʻi'], ['shared', "ʻi"]]) assert.equal(clipFor(lesson, text, shared), null, 'other accents, or a lesson with no audio yet')
  assert.equal(splitPhrase('*Té u tangutu* *(sit down)* *pē hē.* I will sit.'), 'Té u tangutu pē hē.')
  assert.equal(splitPhrase("*Na'á ku lele 'i hala* *(road).* I ran."), "Na'á ku lele 'i hala.")
  for (const line of ["*Na'á ku kai.* I ate.", '*fále* → *falé ni*', '*Té u tangutu* *(sit down)* *pē hē.* I will sit.']) assert.equal(isExampleLine(line), true)
  for (const line of ["*Ou* is used after *'oku*.", 'So *kai* is eat.', undefined]) assert.equal(isExampleLine(line), false)
  for (const line of ["*'Okú na lea.* → *'Oku nau lea.*", '*fale mohe*. dormitory', undefined]) assert.equal(splitPhrase(line), null)
}))

test('lesson text without a clip shows no listen button', () => withServer(async server => {
  const { Examples, Table } = await server.ssrLoadModule('/src/premium/components/lesson/Blocks.jsx')
  const html = renderToStaticMarkup(createElement(MemoryRouter, null,
    createElement(Examples, { pairs: [{ tongan: 'Té ke kai.', english: 'You will eat.' }] }),
    createElement(Table, { head: ['Tongan', 'English'], body: [['*kai*', 'eat']] })))
  assert.ok(html.includes('Té ke kai.') && !html.includes('class="say"'), 'no lesson context, no button')
}))

test('a button follows each Tongan phrase in a cell, and only when asked for', () => withServer(async server => {
  const { Md } = await server.ssrLoadModule('/src/premium/components/lesson/InlineMarkdown.jsx')
  const say = ({ text }) => createElement('i', null, `[${text}]`)
  const html = props => renderToStaticMarkup(createElement(Md, props))
  assert.match(html({ text: '*Kai!* Eat!', say }), /Kai!.*\[Kai!\].*Eat!/)
  assert.ok(!html({ text: '*Kai!* Eat!' }).includes('['))
}))

test('every listed clip is served, and every served clip is listed', () => {
  const clips = JSON.parse(fs.readFileSync(path.join(app, 'src/data/lesson-audio.json'), 'utf8'))
  const { shared = {}, ...lessons } = clips
  const listed = Object.entries(lessons).flatMap(([n, keys]) => Object.values(keys).map(id => `${n.padStart(2, '0')}/${id}.mp3`)).sort()
  const folder = path.join(app, 'public/audio/lessons')
  const served = fs.existsSync(folder) ? fs.readdirSync(folder, { recursive: true }).filter(name => name.endsWith('.mp3')).sort() : []
  assert.deepEqual(served, listed)
  for (const [n, id] of Object.values(shared)) assert.ok(listed.includes(`${String(n).padStart(2, '0')}/${id}.mp3`), id)
})
