// The rules for src/premium/data/dictionary-english-answers.json (plan
// 2026-12-12-english-answer-pages), shared by scripts/check-english-answers.mjs
// and src/premium/test/english-answers.test.js.
//
// Every Tongan string is printed at the line it cites: a line of the app's
// lesson copy (book/Chapter-NN.md), inside the lesson's own italics, or a line
// of src/seo/pages/greetings.js. A phrase must stand at every line it cites; a
// Tongan string inside the lead or a note must stand at one of the lines that
// text cites. No string of an answer carries an em dash or a spaced hyphen
// used as one (published copy). With a built site, every link resolves to a
// prerendered page and the answer page carries its phrases.

import fs from 'node:fs'
import path from 'node:path'
import { okinafy } from '../../src/lib/okinafy.js'
import { answerList, answerTongan } from '../../src/premium/lib/dictionary-answers.js'

export const ANSWER_SOURCE = /^(book\/Chapter-\d{2}\.md|src\/seo\/pages\/greetings\.js):(\d+)$/

const fold = (text) => String(text).normalize('NFC').toLowerCase()

// The line as it reads: a JS source line loses its escaped quotes.
function lineText(file, line) {
  return file.endsWith('.js') ? line.replace(/\\'/g, "'").replace(/\\"/g, '"') : line
}

// The italic stretches of a lesson line.
const italics = (line) => [...line.matchAll(/\*([^*]+)\*/g)].map((found) => found[1])

function holds(file, line, tongan) {
  const want = fold(tongan)
  if (file.startsWith('book/')) return italics(line).some((part) => fold(part).includes(want))
  return fold(line).includes(want)
}

export function readSourceLines(root, answers) {
  const cache = new Map()
  for (const answer of answerList(answers)) {
    const all = [answer.lead, ...(answer.phrases || []), ...(answer.notes || [])]
    for (const item of all) for (const source of item?.sources || []) {
      const found = ANSWER_SOURCE.exec(source)
      if (!found || cache.has(found[1])) continue
      const full = path.join(root, found[1])
      cache.set(found[1], fs.existsSync(full) ? fs.readFileSync(full, 'utf8').split('\n') : null)
    }
  }
  return cache
}

const DASHES = /—| - /

// Returns a list of problems, empty when the file keeps every rule.
// files: Map of source file to its lines (readSourceLines). master: an optional
// folder holding the master lessons (Chapter-NN.md), read to confirm a lesson's
// Tongan still stands in the master copy. dist: an optional built site.
export function answerProblems({ answers, files, index = null, master = null, dist = null }) {
  const problems = []
  const list = answerList(answers)
  if (!list.length) problems.push('the answers file holds no answers')
  const slugs = new Set()
  for (const answer of list) {
    const at = `answer "${answer.slug}"`
    if (!answer.slug || slugs.has(answer.slug)) problems.push(`${at}: missing or repeated slug`)
    slugs.add(answer.slug)
    if (index && !index.englishBySlug.has(answer.slug)) problems.push(`${at}: no English page /dictionary/english/${answer.slug}`)
    if (!answer.lead?.text) problems.push(`${at}: no lead`)
    if (!Array.isArray(answer.phrases) || !answer.phrases.length) problems.push(`${at}: no phrases`)
    if (!Array.isArray(answer.links) || !answer.links.length) problems.push(`${at}: no links`)

    const cite = (item, what) => {
      const sources = item?.sources || []
      if (!sources.length) problems.push(`${at}, ${what}: cites no line`)
      return sources.map((source) => {
        const found = ANSWER_SOURCE.exec(source)
        if (!found) { problems.push(`${at}, ${what}: "${source}" is not a lesson line or a greetings.js line`); return null }
        const lines = files.get(found[1])
        const number = Number(found[2])
        if (!lines) { problems.push(`${at}, ${what}: ${found[1]} cannot be read`); return null }
        if (number < 1 || number > lines.length) { problems.push(`${at}, ${what}: ${source} is past the end of the file`); return null }
        return { source, file: found[1], line: lineText(found[1], lines[number - 1]) }
      }).filter(Boolean)
    }
    const inMaster = (file, tongan, what) => {
      if (!master || !file.startsWith('book/')) return
      const name = path.join(master, path.basename(file))
      if (!fs.existsSync(name)) { problems.push(`${at}, ${what}: no master copy ${name}`); return }
      // Line by line: a bullet or bold on another line would pair the asterisks wrongly.
      if (!fs.readFileSync(name, 'utf8').split('\n').some((line) => italics(line).some((part) => fold(part).includes(fold(tongan))))) {
        problems.push(`${at}, ${what}: "${tongan}" is not in the master ${path.basename(file)}`)
      }
    }

    // A phrase stands at every line it cites.
    for (const [i, phrase] of (answer.phrases || []).entries()) {
      const what = `phrase ${i + 1} "${phrase.tongan}"`
      if (!phrase.tongan || !phrase.english) problems.push(`${at}, ${what}: needs its Tongan and its English`)
      for (const { source, file, line } of cite(phrase, what)) {
        if (!holds(file, line, phrase.tongan)) problems.push(`${at}, ${what}: not printed at ${source}`)
        inMaster(file, phrase.tongan, what)
      }
      if (answerTongan(phrase.use).length || answerTongan(phrase.english).length) problems.push(`${at}, ${what}: its English or its use carries Tongan; put Tongan in a phrase or a note`)
    }
    // A Tongan string in the lead or a note stands at one of the lines it cites.
    const texts = [['lead', answer.lead], ...(answer.notes || []).map((note, i) => [`note ${i + 1}`, note])]
    for (const [what, item] of texts) {
      if (!item) continue
      const lines = cite(item, what)
      for (const tongan of answerTongan(item.text)) {
        const home = lines.find(({ file, line }) => holds(file, line, tongan))
        if (!home) problems.push(`${at}, ${what}: "${tongan}" is printed at none of ${(item.sources || []).join(', ')}`)
        else inMaster(home.file, tongan, what)
      }
    }
    // Published copy: no em dash, no spaced hyphen as a dash.
    const strings = [answer.lead?.text, ...(answer.phrases || []).flatMap((p) => [p.tongan, p.english, p.use]), ...(answer.notes || []).map((n) => n.text), ...(answer.links || []).map((l) => l.label)]
    for (const text of strings) if (text && DASHES.test(text)) problems.push(`${at}: a dash in "${text}"`)
    // A link that names a lesson goes to that lesson.
    for (const item of answer.links || []) {
      const named = /^Lesson (\d+)\b/.exec(item.label || '')
      if (named && item.to !== `/lessons/${named[1]}`) problems.push(`${at}: the link "${item.label}" goes to ${item.to}`)
      if (!item.to?.startsWith('/')) problems.push(`${at}: the link "${item.label}" is not a site path`)
    }

    // The built site: every link and lesson link is a prerendered page, and the
    // answer page carries its phrases and its links.
    if (dist) {
      const page = (to) => path.join(dist, `${to.replace(/^\//, '').replace(/#.*$/, '')}.html`)
      const targets = [...(answer.links || []).map((l) => l.to), ...(answer.phrases || []).flatMap((p) => (p.sources || []).map((s) => /^book\/Chapter-(\d{2})/.exec(s)).filter(Boolean).map((m) => `/lessons/${Number(m[1])}`))]
      for (const to of new Set(targets)) if (!fs.existsSync(page(to))) problems.push(`${at}: ${to} is not a page of the built site`)
      const own = page(`/dictionary/english/${answer.slug}`)
      if (!fs.existsSync(own)) problems.push(`${at}: the built site has no page for it`)
      else {
        const html = fs.readFileSync(own, 'utf8')
        for (const phrase of answer.phrases || []) if (!html.includes(okinafy(phrase.tongan).replace(/&/g, '&amp;').replace(/</g, '&lt;'))) problems.push(`${at}: the built page lacks "${okinafy(phrase.tongan)}"`)
        for (const item of answer.links || []) if (!html.includes(`href="${item.to}"`)) problems.push(`${at}: the built page lacks a link to ${item.to}`)
      }
    }
  }
  return problems
}
