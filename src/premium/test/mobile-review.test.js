import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { countCourseEvent } from '../lib/course-events.js'
import { resultAction, practiceQuestions, shuffleOptions } from '../lib/quiz-practice.js'

const quizzes = JSON.parse(readFileSync(new URL('../../data/quizzes.json', import.meta.url)))

test('the main action changes at 60% and at a perfect score', () => {
  for (const right of [0, 3, 5]) assert.equal(resultAction(right, 10), 'study')
  for (const right of [6, 8, 9]) assert.equal(resultAction(right, 10), 'practice')
  assert.equal(resultAction(10, 10), 'next')
})

test('practice includes only misses, keeps the full quiz intact and reletters the options', () => {
  const original = structuredClone(quizzes)
  for (const { questions } of Object.values(quizzes)) {
    const answers = questions.map((q, i) => q.options.findIndex(o => o.correct === (i >= 2)))
    const missed = practiceQuestions(questions, answers, () => 0.999)
    assert.deepEqual(missed.map(q => q.id), questions.slice(0, 2).map(q => q.id))
    for (const q of questions) {
      const fresh = shuffleOptions(q, () => 0.999)
      assert.deepEqual(fresh.options.map(o => o.label), q.options.map(o => o.label))
      assert.notDeepEqual(fresh.options.map(o => o.text), q.options.map(o => o.text))
      assert.deepEqual(fresh.options.filter(o => o.correct).map(o => o.text), q.options.filter(o => o.correct).map(o => o.text))
    }
  }
  assert.deepEqual(quizzes, original)
})

test('an explanation referring to another option follows its new letter', () => {
  // No quiz explanation names another option by letter since 2026-12-24, so this one is made up.
  const q = {
    ...quizzes[39].questions[9],
    options: quizzes[39].questions[9].options.map((o, at) => ({ ...o, correct: at === 1, explanation: at === 0 ? 'Not this one: option B is right.' : o.explanation })),
  }
  const { options } = shuffleOptions(q, () => 0)
  const answer = options.find(o => o.correct)
  assert.notEqual(answer.label, 'B')
  assert.ok(options.find(o => o.text === q.options[0].text).explanation.includes('option ' + answer.label))
})

test('course events accept only fixed payloads and honour opt-outs', () => {
  const events = []
  const goatcounter = { count: e => events.push(e) }
  const win = { goatcounter, location: { hash: '#private', href: 'private' } }
  for (const kind of ['pdf', 'epub', 'start', 'start']) assert.equal(countCourseEvent(kind, win), true)
  assert.equal(countCourseEvent('private', win), false)
  assert.equal(countCourseEvent('constructor', win), false)
  assert.equal(countCourseEvent('start', { goatcounter, location: { search: '?private' } }), false)
  assert.equal(countCourseEvent('pdf', { goatcounter, localStorage: { getItem: () => 't' } }), false)
  assert.equal(countCourseEvent('start', { goatcounter: { ...goatcounter, filter: () => true } }), false)
  assert.equal(countCourseEvent('epub', { goatcounter: { count() { throw new Error() } } }), false)
  assert.equal(countCourseEvent('pdf', {}), false)
  assert.deepEqual(events.map(e => e.path), ['book-download-pdf', 'book-download-epub', 'lesson-start', 'lesson-start'])
  for (const event of events) {
    assert.deepEqual(Object.keys(event).sort(), ['event', 'path', 'referrer', 'title'])
    assert.equal(event.event, true)
    assert.equal(event.referrer, '')
    assert.ok(!JSON.stringify(event).includes('private'))
  }
})
