// The rules for src/premium/data/dictionary-english-answers.json (plan
// 2026-12-12-english-answer-pages), shared by scripts/check-english-answers.mjs
// and src/premium/test/english-answers.test.js.
//
// Where the Tongan comes from. A cited line "prints" a Tongan string when the
// string stands in one of the line's Tongan spans: in a lesson line
// (book/Chapter-NN.md), the lesson's own italics, bold taken out first; in a
// line of src/seo/pages/greetings.js, its *marked* text or a ton: value.
// - A phrase (its tongan field) must be a whole span, give or take outer
//   punctuation, at every line in its sources.
// - The lead and each note mark their Tongan with asterisks. Each marked string
//   must stand inside a span at one of the item's sources, starting and ending
//   on a word edge (the fakauʻa counts as part of a word, so "Io!" is not
//   "'Io!"), and every one of those sources must print one of the item's
//   marked strings. Lines that only support the English go in context.
// - Every word of a phrase or a marked string is a Tongan form the dictionary
//   knows (marks and fakauʻa set aside), so English a lesson happens to
//   italicise ("*not*") cannot pass as Tongan; a span wholly in brackets
//   ("*(yes)*") is an English gloss and prints no Tongan. Names are not in the
//   dictionary, so a phrase carrying one fails: choose another line.
// - Outside the marks the check catches Tongan spelling (a fakauʻa, a straight
//   apostrophe, a vowel with a macron) and any word of the answer's own Tongan
//   written plain. A Tongan word with none of those marks and not in the
//   answer's own Tongan ("lelei") is not caught here; the judge reads for it.
//   English, use and link labels carry no marks at all.
// - No field that is published is blank, and none carries an em dash or a
//   spaced hyphen used as one.
// - Links are site paths with no fragment; a label naming a lesson goes to it;
//   every lesson a phrase cites is linked, and /greetings when a line of it is.
// With a built site the answer block of the page is read in its own section
// (data-answer), block by block as prerender writes it: the lead paragraph
// must read exactly as the lead, each list item exactly as its phrase (Tongan,
// English, use), then the reply, each note and the links, in order and nothing
// missing or extra. Text in the head (the description) does not count.

import fs from 'node:fs'
import path from 'node:path'
import { okinafy } from '../../src/lib/okinafy.js'
import { answerList, answerTongan } from '../../src/premium/lib/dictionary-answers.js'

export const ANSWER_SOURCE = /^(book\/Chapter-\d{2}\.md|src\/seo\/pages\/greetings\.js):(\d+)$/

const fold = (text) => String(text).normalize('NFC').toLowerCase()
// A word without its marks: what "the same word, written plain" means.
const bare = (text) => fold(text).normalize('NFD').replace(/\p{M}/gu, '').replace(/['ʻ’‘]/g, '')
const EDGE = /[\p{L}\p{M}'ʻ’‘]/u
const OUTER = /^[\s.,;:!?“”"()]+|[\s.,;:!?“”"()]+$/g
const trimOuter = (text) => fold(text).replace(OUTER, '')
const DASHES = /—| - /
const PLAIN_TONGAN = /['ʻ]|[āēīōūĀĒĪŌŪ]/

// The Tongan spans a line prints.
function italics(line) {
  const text = line.replace(/\*\*[^*]+\*\*/g, ' ').replace(/^\s*\*\s+/, '')
  // An odd count means a span runs across lines: none of this line's pairs can be trusted.
  if ((text.match(/\*/g) || []).length % 2) return []
  // A span wholly in brackets is an English gloss: *(yes)*.
  return [...text.matchAll(/\*([^*]+)\*/g)].map((found) => found[1]).filter((span) => !/^\s*\(.*\)\s*$/.test(span))
}
export function lineSpans(file, raw) {
  if (file.startsWith('book/')) return italics(raw)
  const spans = [...raw.matchAll(/\bton:\s*'((?:[^'\\]|\\.)*)'/g)].map((found) => found[1].replace(/\\(.)/g, '$1'))
  return [...spans, ...italics(raw.replace(/\\'/g, "'").replace(/\\"/g, '"'))]
}

// The whole span, give or take outer punctuation.
const wholeSpan = (spans, tongan) => spans.some((span) => trimOuter(span) === trimOuter(tongan))
// Inside a span, starting and ending on a word edge.
function withinSpan(spans, tongan) {
  const want = trimOuter(tongan)
  if (!want) return false
  return spans.some((span) => {
    const text = fold(span)
    for (let at = text.indexOf(want); at >= 0; at = text.indexOf(want, at + 1)) {
      const before = text[at - 1]
      const after = text[at + want.length]
      if ((!before || !EDGE.test(before)) && (!after || !EDGE.test(after))) return true
    }
    return false
  })
}

export function readSourceLines(root, answers) {
  const cache = new Map()
  for (const answer of answerList(answers)) {
    const all = [answer.lead, ...(answer.phrases || []), ...(answer.notes || [])]
    for (const item of all) for (const source of [...(item?.sources || []), ...(item?.context || [])]) {
      const found = ANSWER_SOURCE.exec(source)
      if (!found || cache.has(found[1])) continue
      const full = path.join(root, found[1])
      cache.set(found[1], fs.existsSync(full) ? fs.readFileSync(full, 'utf8').split('\n') : null)
    }
  }
  return cache
}

// The Tongan forms the dictionary knows, each word bare (see bare above).
const knownForms = new WeakMap()
function tonganForms(index) {
  if (!knownForms.has(index)) {
    const forms = new Set()
    for (const entry of index.entries) for (const form of [entry.tongan, entry.display, entry.alsoTyped]) {
      for (const word of String(form || '').split(/[^\p{L}\p{M}'ʻ’‘]+/u)) if (bare(word)) forms.add(bare(word))
    }
    knownForms.set(index, forms)
  }
  return knownForms.get(index)
}
// Under the definitive accent a long vowel splits into two, the second
// stressed (Lesson 44: pō, poó ni), so poó is read as pō. Only a written accent
// at the end of the word does this. Neither plain "poo" nor internal "maáma"
// contracts. As before, a direct match without marks takes precedence.
const accentFolded = (word) => word.normalize('NFD').replace(/([aeiou])\1\u0301$/iu, '$1')
const knownWord = (index, word) => tonganForms(index).has(bare(word)) || tonganForms(index).has(bare(accentFolded(word)))
export const unknownWords = (index, tongan) => (index ? String(tongan).split(/[^\p{L}\p{M}'ʻ’‘]+/u).filter((word) => bare(word) && !knownWord(index, word)) : [])

const blank = (value) => typeof value !== 'string' || !value.trim()
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", middot: '·', nbsp: ' ' }
const htmlText = (html) => html.replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt|quot|#39|middot|nbsp);/g, (_, name) => ENTITIES[name]).replace(/\s+/g, ' ')
const plain = (text) => String(text).replace(/\*([^*]+)\*/g, (_, tongan) => okinafy(tongan)).replace(/\s+/g, ' ').trim()
const squash = (text) => String(text ?? '').replace(/\s+/g, ' ').trim()

// The built page of a site path, or null. Prerender writes path.html for every route.
export function distReader(dist) {
  return (to) => {
    const file = path.join(dist, `${to.replace(/^\//, '')}.html`)
    return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null
  }
}

// Returns a list of problems, empty when the file keeps every rule.
// files: Map of source file to its lines (readSourceLines). master: an optional
// folder holding the master lessons (Chapter-NN.md). readPage: an optional
// reader of the built site (distReader(dist)).
export function answerProblems({ answers, files, index = null, master = null, readPage = null }) {
  const problems = []
  const list = answerList(answers)
  if (!list.length) problems.push('the answers file holds no answers')
  const slugs = new Set()
  const masterLines = new Map()
  for (const answer of list) {
    const at = `answer "${answer.slug}"`
    if (blank(answer.slug) || slugs.has(answer.slug)) problems.push(`${at}: missing or repeated slug`)
    slugs.add(answer.slug)
    if (index && !index.englishBySlug.has(answer.slug)) problems.push(`${at}: no English page /dictionary/english/${answer.slug}`)
    if (blank(answer.lead?.text)) problems.push(`${at}: no lead`)
    const phrases = Array.isArray(answer.phrases) ? answer.phrases : []
    const notes = Array.isArray(answer.notes) ? answer.notes : []
    const links = Array.isArray(answer.links) ? answer.links : []
    if (!phrases.filter((p) => !p.reply).length) problems.push(`${at}: no phrases`)
    if (phrases.filter((p) => p.reply).length > 1) problems.push(`${at}: more than one reply`)
    if (!links.length) problems.push(`${at}: no links`)

    const read = (source, what) => {
      const found = ANSWER_SOURCE.exec(source)
      if (!found) { problems.push(`${at}, ${what}: "${source}" is not a lesson line or a greetings.js line`); return null }
      const lines = files.get(found[1])
      const number = Number(found[2])
      if (!lines) { problems.push(`${at}, ${what}: ${found[1]} cannot be read`); return null }
      if (number < 1 || number > lines.length) { problems.push(`${at}, ${what}: ${source} is past the end of the file`); return null }
      if (!lines[number - 1].trim()) { problems.push(`${at}, ${what}: ${source} is a blank line`); return null }
      return { source, file: found[1], spans: lineSpans(found[1], lines[number - 1]) }
    }
    const cite = (item, what) => (item?.sources || []).map((source) => read(source, what)).filter(Boolean)
    const context = (item, what) => { for (const source of item?.context || []) read(source, `${what} (context)`) }
    const inMaster = (file, tongan, test, what) => {
      if (!master || !file.startsWith('book/')) return
      const name = path.join(master, path.basename(file))
      if (!masterLines.has(name)) masterLines.set(name, fs.existsSync(name) ? fs.readFileSync(name, 'utf8').split('\n') : null)
      const lines = masterLines.get(name)
      if (!lines) { problems.push(`${at}, ${what}: no master copy ${name}`); return }
      if (!lines.some((line) => test(lineSpans(file, line), tongan))) problems.push(`${at}, ${what}: "${tongan}" is not in the master ${path.basename(file)}`)
    }

    // The answer's own Tongan words, to catch one written plain.
    const own = new Set()
    for (const tongan of [...phrases.map((p) => p.tongan), ...answerTongan(answer.lead?.text), ...notes.flatMap((n) => answerTongan(n.text))]) {
      for (const word of String(tongan || '').split(/[^\p{L}\p{M}'ʻ’]+/u)) if (bare(word).length >= 3) own.add(bare(word))
    }
    const outside = (text, what, marksAllowed) => {
      if (typeof text !== 'string') return
      const stars = (text.match(/\*/g) || []).length
      if (!marksAllowed && stars) { problems.push(`${at}, ${what}: carries Tongan marks; Tongan goes in a phrase, the lead or a note`); return }
      if (stars % 2) { problems.push(`${at}, ${what}: an unpaired asterisk`); return }
      if (/\*\s*\*/.test(text)) problems.push(`${at}, ${what}: an empty mark`)
      const rest = text.replace(/\*[^*]+\*/g, ' ')
      if (PLAIN_TONGAN.test(rest)) problems.push(`${at}, ${what}: Tongan spelling outside the marks in "${rest.trim()}"`)
      for (const word of rest.split(/[^\p{L}\p{M}]+/u)) if (own.has(bare(word))) problems.push(`${at}, ${what}: "${word}" is Tongan written plain`)
    }

    // A phrase is a whole span at every line it cites.
    for (const [i, phrase] of phrases.entries()) {
      const what = `${phrase.reply ? 'reply' : 'phrase'} ${i + 1} "${phrase.tongan}"`
      if (blank(phrase.tongan) || blank(phrase.english)) { problems.push(`${at}, ${what}: needs its Tongan and its English`); continue }
      if (/\*/.test(phrase.tongan)) problems.push(`${at}, ${what}: the tongan field takes no asterisks`)
      for (const word of unknownWords(index, phrase.tongan)) problems.push(`${at}, ${what}: "${word}" is not a Tongan word the dictionary knows`)
      if (typeof phrase.use !== 'undefined' && typeof phrase.use !== 'string') problems.push(`${at}, ${what}: its use is not text`)
      const lines = cite(phrase, what)
      if (!(phrase.sources || []).length) problems.push(`${at}, ${what}: cites no line`)
      for (const { source, file, spans } of lines) {
        if (!wholeSpan(spans, phrase.tongan)) problems.push(`${at}, ${what}: not printed whole at ${source}`)
        else inMaster(file, phrase.tongan, wholeSpan, what)
      }
      context(phrase, what)
      outside(phrase.english, `${what}, its English`, false)
      outside(phrase.use, `${what}, its use`, false)
    }
    // The lead and the notes: every marked string at one of its lines, every line printing one.
    const texts = [['lead', answer.lead], ...notes.map((note, i) => [`note ${i + 1}`, note])]
    for (const [what, item] of texts) {
      if (!item) continue
      if (blank(item.text)) { if (what !== 'lead') problems.push(`${at}, ${what}: blank`); continue }
      const marked = answerTongan(item.text)
      if (what === 'lead' && !marked.length) problems.push(`${at}, lead: marks no Tongan`)
      if (!marked.length && (item.sources || []).length) problems.push(`${at}, ${what}: cites lines for Tongan but marks none; move them to context`)
      if (marked.length && !(item.sources || []).length) problems.push(`${at}, ${what}: cites no line`)
      const lines = cite(item, what)
      for (const tongan of marked) {
        if (blank(tongan)) continue
        for (const word of unknownWords(index, tongan)) problems.push(`${at}, ${what}: "${word}" in "${tongan}" is not a Tongan word the dictionary knows`)
        const home = lines.find(({ spans }) => withinSpan(spans, tongan))
        if (!home) problems.push(`${at}, ${what}: "${tongan}" is printed at none of ${(item.sources || []).join(', ')}`)
        else inMaster(home.file, tongan, withinSpan, what)
      }
      for (const { source, spans } of lines) {
        if (!marked.some((tongan) => withinSpan(spans, tongan))) problems.push(`${at}, ${what}: ${source} prints none of its Tongan`)
      }
      context(item, what)
      outside(item.text, what, true)
    }
    // Published copy: no em dash, no spaced hyphen as a dash.
    const strings = [answer.lead?.text, ...phrases.flatMap((p) => [p.tongan, p.english, p.use]), ...notes.map((n) => n.text), ...links.map((l) => l.label)]
    for (const text of strings) if (typeof text === 'string' && DASHES.test(text)) problems.push(`${at}: a dash in "${text}"`)
    // Links lead to site pages; the lessons and the greetings page cited are among them.
    for (const item of links) {
      if (blank(item.label)) { problems.push(`${at}: a link to ${item.to} has no label`); continue }
      outside(item.label, `the link "${item.label}"`, false)
      if (typeof item.to !== 'string' || !/^\/[a-z0-9/-]*$/.test(item.to)) { problems.push(`${at}: the link "${item.label}" goes to "${item.to}", not a plain site path (no fragment, no query)`); continue }
      const named = /^Lesson (\d+)\b/.exec(item.label)
      if (named && item.to !== `/lessons/${named[1]}`) problems.push(`${at}: the link "${item.label}" goes to ${item.to}`)
    }
    const linked = new Set(links.map((l) => l.to))
    const cited = phrases.flatMap((p) => p.sources || [])
    for (const lesson of new Set(cited.map((s) => /^book\/Chapter-(\d{2})/.exec(s)).filter(Boolean).map((m) => `/lessons/${Number(m[1])}`))) {
      if (!linked.has(lesson)) problems.push(`${at}: a phrase cites ${lesson.slice(1).replace('/', ' ')}, and the links do not go to ${lesson}`)
    }
    const allSources = [answer.lead, ...phrases, ...notes].flatMap((item) => item?.sources || [])
    if (allSources.some((s) => s.startsWith('src/seo/pages/greetings.js')) && !linked.has('/greetings')) problems.push(`${at}: it cites the greetings page, and the links do not go to /greetings`)

    // The built site: every target is a page, and the page's answer section says it all, in order.
    if (readPage) {
      const lessons = cited.map((s) => /^book\/Chapter-(\d{2})/.exec(s)).filter(Boolean).map((m) => `/lessons/${Number(m[1])}`)
      for (const to of new Set([...links.map((l) => l.to), ...lessons])) if (typeof to === 'string' && !readPage(to)) problems.push(`${at}: ${to} is not a page of the built site`)
      const html = readPage(`/dictionary/english/${answer.slug}`)
      const section = html && new RegExp(`<section data-answer="${answer.slug}"[^>]*>([\\s\\S]*?)</section>`).exec(html)
      if (!html) problems.push(`${at}: the built site has no page for it`)
      else if (!section) problems.push(`${at}: the built page has no answer section (data-answer="${answer.slug}")`)
      else {
        const regular = phrases.filter((p) => !p.reply)
        const reply = phrases.find((p) => p.reply)
        const blocks = [...section[1].matchAll(/<(p|ul)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((found) => ({ tag: found[1], html: found[2] }))
        const shape = ['p', 'ul', ...(reply ? ['p'] : []), ...notes.map(() => 'p'), 'p']
        const same = (got, want, what) => {
          if (squash(got) !== squash(want)) problems.push(`${at}: in the built answer section, ${what} reads "${squash(got)}", not "${squash(want)}"`)
        }
        if (blocks.map((b) => b.tag).join(' ') !== shape.join(' ')) {
          problems.push(`${at}: the built answer section is made of ${blocks.map((b) => b.tag).join(' ') || 'nothing'}; the data needs ${shape.join(' ')} (lead, phrases${reply ? ', reply' : ''}, ${notes.length} note${notes.length === 1 ? '' : 's'}, links)`)
        } else {
          let k = 0
          same(htmlText(blocks[k++].html), plain(answer.lead?.text || ''), 'the lead')
          const items = [...blocks[k++].html.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map((found) => found[1].split(/<br\s*\/?>/).map((part) => htmlText(part)))
          if (items.length !== regular.length) problems.push(`${at}: the built answer section lists ${items.length} phrase(s); the data has ${regular.length}`)
          for (const [n, phrase] of regular.entries()) {
            const parts = items[n] || []
            const what = `phrase ${n + 1} "${phrase.tongan}"`
            same(parts[0], okinafy(phrase.tongan), `${what}'s Tongan`)
            same(parts[1], phrase.english, `${what}'s English`)
            if (phrase.use) same(parts[2], phrase.use, `${what}'s use`)
          }
          if (reply) same(htmlText(blocks[k++].html), `The reply: ${okinafy(reply.tongan)} ${reply.english}${reply.use ? ` ${reply.use}` : ''}`, 'the reply')
          for (const [n, note] of notes.entries()) same(htmlText(blocks[k++].html), plain(note.text), `note ${n + 1}`)
          const anchors = [...blocks[k].html.matchAll(/<a\b[^>]*\bhref="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)].map((found) => ({ to: found[1], label: squash(htmlText(found[2])) }))
          if (anchors.length !== links.length) problems.push(`${at}: the built answer section has ${anchors.length} link(s); the data has ${links.length}`)
          for (const [n, item] of links.entries()) {
            const got = anchors[n]
            if (!got || got.to !== item.to || got.label !== squash(item.label)) problems.push(`${at}: in the built answer section, link ${n + 1} is ${got ? `"${got.label}" to ${got.to}` : 'missing'}, not "${item.label}" to ${item.to}`)
          }
        }
      }
    }
  }
  return problems
}

// The cited lesson lines (sources and context) whose site copy is not in the
// master lesson word for word. The site's lessons lag the master (the book
// source review of 2026-09 changed the master), so an English claim resting on
// one of these lines is read against the master's version; the Step 9 judge
// found four that had drifted. A notice, not a failure: most differences touch
// other sentences of the line.
export function masterDrift({ answers, files, master }) {
  if (!master) return []
  const masters = new Map()
  const drift = new Set()
  for (const answer of answerList(answers)) {
    const items = [answer.lead, ...(answer.phrases || []), ...(answer.notes || [])]
    for (const source of items.flatMap((item) => [...(item?.sources || []), ...(item?.context || [])])) {
      const found = ANSWER_SOURCE.exec(source)
      if (!found || !found[1].startsWith('book/')) continue
      const lines = files.get(found[1])
      const name = path.join(master, path.basename(found[1]))
      if (!masters.has(name)) masters.set(name, fs.existsSync(name) ? new Set(fs.readFileSync(name, 'utf8').split('\n').map((line) => line.trim())) : null)
      const line = lines?.[Number(found[2]) - 1]
      if (line && masters.get(name) && !masters.get(name).has(line.trim())) drift.add(source)
    }
  }
  return [...drift].sort()
}

// The faults the check must catch, each planted in a copy of the data. Used by
// --self-test and by the tests. Each gives the copy and, where the fault is in
// the built page, a reader that serves the doctored page.
export function plantedFaults(answers, readPage = null) {
  const copy = () => structuredClone(answers)
  const first = (data) => answerList(data)[0]
  const faults = []
  const add = (name, change, reader = null) => { const data = copy(); change(first(data)); faults.push({ name, answers: data, readPage: reader }) }
  add('a changed letter in a phrase', (a) => { const p = a.phrases[0]; p.tongan = p.tongan.replace(/[aeiouāēīōū]/, (v) => (v === 'a' ? 'o' : 'a')) })
  const glottal = (answerList(answers)[0]?.phrases || []).findIndex((p) => /^['ʻ]/.test(p.tongan))
  if (glottal >= 0) add('a phrase that drops its opening fakauʻa', (a) => { a.phrases[glottal].tongan = a.phrases[glottal].tongan.replace(/^['ʻ]/, '') })
  add('an English word given as the Tongan', (a) => { a.phrases[a.phrases.length - 1].tongan = 'the' })
  add('a lead citation moved to a line that prints none of it', (a) => { a.lead.sources[0] = a.lead.sources[0].replace(/:\d+$/, ':2') })
  add('a note with its marks taken off', (a) => { const n = a.notes.find((x) => /\*/.test(x.text)); if (n) n.text = n.text.replace(/\*/g, '') })
  add('a Tongan word written plain in a note', (a) => { a.notes[0].text += ' Malo.' })
  add('Tongan spelling in a phrase\'s use', (a) => { a.phrases[0].use = `${a.phrases[0].use || ''} mālō`.trim() })
  add('a blank lead, phrase and link label', (a) => { a.lead.text = '   '; a.phrases[0].tongan = ' '; a.phrases[0].english = ' '; a.links[0].label = '' })
  add('a planted em dash', (a) => { a.phrases[0].english += ' — planted' })
  add('an invented fragment on a link', (a) => { a.links[0].to += '#nowhere' })
  add('the lesson link taken out', (a) => { a.links = a.links.filter((l) => !l.to.startsWith('/lessons/')) })
  // The judge's second look, 2026-12-12: English a lesson italicises, given as Tongan.
  add('an English word a lesson italicises, marked as Tongan in a note', (a) => { const n = a.notes[a.notes.length - 1]; n.text += ' Use it *not* for everyday thanks.'; n.sources = [...n.sources, 'book/Chapter-05.md:79'] })
  add('a bracketed English gloss given as the reply', (a) => {
    const r = a.phrases.find((p) => p.reply) || a.phrases[a.phrases.length - 1]
    Object.assign(r, { tongan: 'Yes!', english: 'That is so.', sources: ['book/Chapter-01.md:140'], context: [] })
    a.links = [...a.links, { to: '/lessons/1', label: 'Lesson 1' }]
  })
  if (readPage) {
    const slug = answerList(answers)[0]?.slug
    const own = `/dictionary/english/${slug}`
    const page = readPage(own) || ''
    add('the answer section gone, the head left as it was', () => {}, (to) => (to === own ? page.replace(/<section data-answer=[\s\S]*?<\/section>/, '') : readPage(to)))
    add('a link target missing from the built site', () => {}, (to) => (to === answerList(answers)[0]?.links?.[0]?.to ? null : readPage(to)))
    const inSection = (edit) => (to) => (to === own ? page.replace(/<section data-answer=[\s\S]*?<\/section>/, edit) : readPage(to))
    add('a phrase missing from the answer section', () => {}, inSection((block) => block.replace(okinafy(answerList(answers)[0].phrases[1].tongan), '')))
    // The lead repeats the first phrase and its English; the item must still say them.
    const firstPhrase = answerList(answers)[0]?.phrases?.[0]
    if (firstPhrase) add('the first phrase\'s Tongan and English gone from its item, the lead still saying them', () => {},
      inSection((block) => block.replace(/(<li\b[^>]*>)[\s\S]*?<br>[\s\S]*?<br>/, '$1')))
    add('the first phrase\'s whole item gone, its use blank', (a) => { a.phrases[0].use = '' }, inSection((block) => block.replace(/<li\b[^>]*>[\s\S]*?<\/li>/, '')))
  }
  return faults
}
