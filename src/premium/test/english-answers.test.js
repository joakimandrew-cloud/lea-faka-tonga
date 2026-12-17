// The answer blocks on English dictionary pages (plan 2026-12-12-english-
// answer-pages): the data keeps its rules, every planted fault is caught (the
// loopholes the 2026-12-12 review found among them), and the index puts each
// answer on its page and nowhere else.

import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { APP_ROOT, ANSWERS_FILE, loadDictionaryIndex } from '../../../scripts/lib/dictionary-data.mjs'
import { answerProblems, lineSpans, plantedFaults, readSourceLines, unknownWords } from '../../../scripts/lib/english-answers.mjs'
import { answerSegments, attachAnswers, sourceLesson } from '../lib/dictionary-answers.js'

const answers = JSON.parse(fs.readFileSync(path.join(APP_ROOT, ANSWERS_FILE), 'utf8'))
const files = readSourceLines(APP_ROOT, answers)
const index = loadDictionaryIndex()

// A built page of each answer, written here so the test needs no build: the
// answer section as prerender writes it, and a head that repeats the phrases.
const thanks = index.englishBySlug.get('thank-you')
const sectionOf = (slug, a) => [
  `<section data-answer="${slug}"><p>${a.lead.map(s => s.text).join('')}</p><ul>`,
  ...a.phrases.map(p => `<li><span lang="to">${p.display}</span><br>${p.english}${p.use ? `<br>${p.use}` : ''}</li>`),
  `</ul>`,
  a.reply ? `<p><b>The reply:</b> <span lang="to">${a.reply.display}</span> ${a.reply.english}${a.reply.use ? ` ${a.reply.use}` : ''}</p>` : '',
  ...a.notes.map(n => `<p>${n.map(s => s.text).join('')}</p>`),
  `<p>${a.links.map(l => `<a href="${l.to}">${l.label}</a>`).join(' &middot; ')}</p></section>`,
].join('')
const pages = new Map(answers.answers.map(({ slug }) => {
  const a = index.englishBySlug.get(slug).answer
  const head = `<meta name="description" content="${a.phrases.map(p => `${p.display} ${p.english}`).join(' ')}">`
  return [`/dictionary/english/${slug}`, `<html><head>${head}</head><body>${sectionOf(slug, a)}</body></html>`]
}))
for (const to of ['/dictionary/english/hello', '/dictionary/english/goodbye', '/dictionary/english/greetings', '/dictionary/english/no', '/dictionary/english/yes', '/dictionary/english/sorry', '/dictionary/english/please', '/dictionary/english/thank-you']) if (!pages.has(to)) pages.set(to, '<html></html>')
const readPage = to => pages.get(to) ?? (/^\/(greetings|lessons\/\d+|drill\/[a-z-]+)$/.test(to) ? '<html></html>' : null)

test('every answer keeps its rules against the lines it cites, and its built section says it all', () => {
  assert.deepEqual(answerProblems({ answers, files, index, readPage }), [])
})

const clean = answerProblems({ answers, files, index, readPage }).length
for (const fault of plantedFaults(answers, readPage)) {
  test(`caught: ${fault.name}`, () => {
    const problems = answerProblems({ answers: fault.answers, files: readSourceLines(APP_ROOT, fault.answers), index, readPage: fault.readPage || readPage })
    assert.ok(problems.length > clean, `${fault.name} was not caught`)
  })
}

test('the faults the 2026-12-12 review planted are all in the list', () => {
  const names = plantedFaults(answers, readPage).map(f => f.name)
  for (const want of ['a phrase that drops its opening fakauʻa', 'an English word given as the Tongan', 'a lead citation moved to a line that prints none of it',
    'a note with its marks taken off', 'a Tongan word written plain in a note', 'a blank lead, phrase and link label', 'an invented fragment on a link',
    'the answer section gone, the head left as it was', 'a link target missing from the built site',
    'the first phrase\'s Tongan and English gone from its item, the lead still saying them', 'the first phrase\'s whole item gone, its use blank',
    'an English word a lesson italicises, marked as Tongan in a note', 'a bracketed English gloss given as the reply']) assert.ok(names.includes(want), want)
})

test('a greetings.js line prints only its marked text and its ton values', () => {
  assert.deepEqual(lineSpans('src/seo/pages/greetings.js', "        'for working, and the answer to any of these is *\\'Io!*',"), ["'Io!"])
  assert.deepEqual(lineSpans('src/seo/pages/greetings.js', "        { ton: 'Mālō e \\'ofa!', en: 'Thank you for your kindness.' },"), ["Mālō e 'ofa!"])
  assert.deepEqual(lineSpans('book/Chapter-14.md', '**Note:** a *one* and *two'), [])
  assert.deepEqual(lineSpans('book/Chapter-01.md', "*'Io* *(yes)* is the standard Tongan word"), ["'Io"])
})

test('the index puts each answer on its English page and leaves the rest without one', () => {
  const slugs = new Set(answers.answers.map(a => a.slug))
  for (const page of index.english) assert.equal(Boolean(page.answer), slugs.has(page.slug), page.slug)
  assert.equal(thanks.answer.phrases[0].display, 'Mālō e ʻofa!')
  assert.deepEqual(thanks.answer.phrases[0].lesson, { number: 14, href: '/lessons/14', label: 'Lesson 14' })
  assert.equal(thanks.answer.reply.display, 'ʻIo!')
  assert.ok(thanks.answer.phrases.every(p => p.display !== 'ʻIo!'), 'the reply is not one of the phrases')
})

test('an answer never makes a page of its own', () => {
  assert.throws(() => attachAnswers([], { answers: [{ slug: 'nowhere', phrases: [] }] }), /no English page/)
})

test('Tongan between asterisks becomes its own segment, shown with the fakauʻa', () => {
  assert.deepEqual(answerSegments("say *Mālō e 'ofa!* now"), [
    { tongan: false, text: 'say ' },
    { tongan: true, text: 'Mālō e ʻofa!' },
    { tongan: false, text: ' now' },
  ])
  assert.equal(sourceLesson('src/seo/pages/greetings.js:148'), null)
})

test('the full dictionary recognises both lesson phrases and the doubled vowel in maama', () => {
  assert.deepEqual(unknownWords(index, 'poó ni'), [])
  assert.deepEqual(unknownWords(index, 'efiafí ni'), [])
  assert.deepEqual(unknownWords(index, 'maama'), [])
})

test('a long vowel under the definitive accent reads as its word, and only with the accent written', () => {
  // Use a fixed vocabulary so a direct match cannot mask a broken fold.
  // The full dictionary now has maama (lamp) as well as mamā (light in weight).
  const words = { entries: [{ tongan: 'pō' }, { tongan: 'ni' }, { tongan: 'mamā' }] }
  assert.deepEqual(unknownWords(words, 'poó ni'), [])
  assert.deepEqual(unknownWords(words, 'poo ni'), ['poo'])
  // A missing root stays unknown, even under a final accent.
  assert.deepEqual(unknownWords(words, 'mōtaá'), ['mōtaá'])
  // The shorter form must be known for the mid-word case to test the boundary.
  assert.deepEqual(unknownWords(words, 'mamā'), [])
  assert.deepEqual(unknownWords(words, 'maáma'), ['maáma'])
  assert.deepEqual(unknownWords(words, 'maáma'.normalize('NFD')), ['maáma'.normalize('NFD')])
})
