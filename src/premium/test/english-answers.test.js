// The answer blocks on English dictionary pages (plan 2026-12-12-english-
// answer-pages): the data keeps its rules, a changed letter or a dash is
// caught, and the index puts each answer on its page and nowhere else.

import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { APP_ROOT, ANSWERS_FILE, loadDictionaryIndex } from '../../../scripts/lib/dictionary-data.mjs'
import { answerProblems, readSourceLines } from '../../../scripts/lib/english-answers.mjs'
import { answerSegments, attachAnswers, sourceLesson } from '../lib/dictionary-answers.js'

const answers = JSON.parse(fs.readFileSync(path.join(APP_ROOT, ANSWERS_FILE), 'utf8'))
const files = readSourceLines(APP_ROOT, answers)

test('every answer keeps its rules against the lines it cites', () => {
  assert.deepEqual(answerProblems({ answers, files, index: loadDictionaryIndex() }), [])
})

test('a changed letter in a phrase and a planted dash are both caught', () => {
  const planted = structuredClone(answers)
  planted.answers[0].phrases[0].tongan = planted.answers[0].phrases[0].tongan.replace('ā', 'a')
  planted.answers[0].notes[0].text += ' — planted'
  const problems = answerProblems({ answers: planted, files })
  assert.ok(problems.some(p => p.includes('not printed at')), problems.join('\n'))
  assert.ok(problems.some(p => p.includes('a dash in')), problems.join('\n'))
})

test('the index puts each answer on its English page and leaves the rest without one', () => {
  const index = loadDictionaryIndex()
  const slugs = new Set(answers.answers.map(a => a.slug))
  for (const page of index.english) assert.equal(Boolean(page.answer), slugs.has(page.slug), page.slug)
  const thanks = index.englishBySlug.get('thank-you')
  assert.equal(thanks.answer.phrases[0].display, 'Mālō e ʻofa!')
  assert.deepEqual(thanks.answer.phrases[0].lesson, { number: 14, href: '/lessons/14', label: 'Lesson 14' })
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
