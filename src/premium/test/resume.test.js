import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { RETURNING_FIRST_PAINT, resumePoint } from '../lib/resume.js'
import { LESSON_PATH_KEY, readPath } from '../lib/lesson-path-store.js'
import { PREMIUM_PROGRESS_KEY, readProgress } from '../lib/progress-migration.js'

// Where the homepage, header and phone menu send a learner (ruled 2026-12-12). Each case is written as the browser stores it.
const range = n => Array.from({ length: n }, (_, i) => i + 1)
const memory = values => ({ getItem: key => values[key] ?? null, setItem: (key, value) => { values[key] = value } })
function saved({ done = [], last, lessons = {} } = {}) {
  return memory({
    [PREMIUM_PROGRESS_KEY]: JSON.stringify({ done, ...(last ? { last } : {}), quiz: {} }),
    [LESSON_PATH_KEY]: JSON.stringify({ version: 1, lessons }),
  })
}
function point(storage) {
  const progress = readProgress(storage)
  return resumePoint({ done: new Set(progress.done), last: progress.last ?? null, path: n => readPath(n, storage) })
}
const brief = ({ kind, returning, to, label, other }) => [kind, returning, to, label, other?.to ?? null]

test('a first visit starts Lesson 1, and cleared or broken storage reads as a first visit', () => {
  const first = ['start', false, '/lessons/1', 'Start Lesson 1', null]
  for (const storage of [memory({}), saved(), memory({ [PREMIUM_PROGRESS_KEY]: '{broken', [LESSON_PATH_KEY]: 'null' }), undefined]) assert.deepEqual(brief(point(storage)), first)
})

test('one lesson opened from the dictionary keeps the first opening and is offered as a second link', () => {
  assert.deepEqual(brief(point(saved({ last: 14 }))), ['start', false, '/lessons/1', 'Start Lesson 1', '/lessons/14'])
  assert.deepEqual(brief(point(saved({ last: 14, lessons: { 14: { read: 3, at: 'how-are-you' } } }))), ['start', false, '/lessons/1', 'Start Lesson 1', '/lessons/14#how-are-you'])
})

test('Lesson 1 counts as under way only past its first section, and reopens at the section last read', () => {
  assert.deepEqual(brief(point(saved({ last: 1 }))), ['start', false, '/lessons/1', 'Start Lesson 1', null])
  assert.deepEqual(brief(point(saved({ last: 1, lessons: { 1: { read: 0, at: 'one' } } }))), ['start', false, '/lessons/1', 'Start Lesson 1', null])
  assert.deepEqual(brief(point(saved({ last: 1, lessons: { 1: { read: 1, at: 'two' } } }))), ['continue', true, '/lessons/1#two', 'Continue Lesson 1', null])
  assert.deepEqual(brief(point(saved({ last: 14, lessons: { 1: { read: 1, at: 'two' } } }))), ['continue', true, '/lessons/1#two', 'Continue Lesson 1', '/lessons/14'])
})

test('a finished lesson leads to the next one not finished, from the lesson finished last', () => {
  assert.deepEqual(brief(point(saved({ done: range(8), last: 8 }))), ['next', true, '/lessons/9', 'Start Lesson 9', null])
  assert.deepEqual(brief(point(saved({ done: range(8), last: 9 }))), ['continue', true, '/lessons/9', 'Continue Lesson 9', null])
  assert.deepEqual(brief(point(saved({ done: range(8), last: 8, lessons: { 9: { read: 2, at: 'no' } } }))), ['continue', true, '/lessons/9#no', 'Continue Lesson 9', null])
  assert.deepEqual(brief(point(saved({ done: [1, 2, 4, 3], last: 3 }))), ['next', true, '/lessons/5', 'Start Lesson 5', null], 'Lesson 4 is already finished')
  assert.deepEqual(brief(point(saved({ done: [52], last: 52 }))), ['next', true, '/lessons/1', 'Start Lesson 1', null], 'the last lesson goes round to the first unfinished one')
  assert.deepEqual(brief(point(saved({ done: range(8), last: 3 }))), ['next', true, '/lessons/9', 'Start Lesson 9', null], 'looking back at a finished lesson changes nothing')
})

test('for a returning learner an opened lesson is a second link until it is read past its first section', () => {
  assert.deepEqual(brief(point(saved({ done: range(8), last: 14 }))), ['next', true, '/lessons/9', 'Start Lesson 9', '/lessons/14'])
  assert.deepEqual(brief(point(saved({ done: range(8), last: 14, lessons: { 14: { read: 1, at: 'b' } } }))), ['continue', true, '/lessons/14#b', 'Continue Lesson 14', '/lessons/9'], 'and Lesson 9 is still offered')
  assert.equal(point(saved({ done: range(8), last: 14, lessons: { 14: { read: 1, at: 'b' } } })).other.label, 'Start Lesson 9')
})

test('reading on without pressing Finish moves forward, and a detour does not undo it', () => {
  const read = { 1: { read: 4, at: 'a' }, 2: { read: 4, at: 'b' } }
  assert.deepEqual(brief(point(saved({ last: 3, lessons: read }))), ['continue', true, '/lessons/3', 'Continue Lesson 3', null])
  assert.deepEqual(brief(point(saved({ last: 14, lessons: read }))), ['continue', true, '/lessons/2#b', 'Continue Lesson 2', '/lessons/14'])
  assert.deepEqual(brief(point(saved({ done: range(8), last: 10, lessons: { 9: { read: 3, at: 'c' } } }))), ['continue', true, '/lessons/10', 'Continue Lesson 10', null])
})

test('all 52 finished offers the lessons to review, whatever was opened last', () => {
  for (const last of [52, 14]) assert.deepEqual(brief(point(saved({ done: range(52), last }))), ['complete', true, '/lessons', 'Review lessons', null])
})

test('a saved section the store cannot read is dropped, and an id is encoded for the address', () => {
  assert.equal(point(saved({ last: 1, lessons: { 1: { read: 2, at: 7 } } })).to, '/lessons/1')
  assert.equal(point(saved({ last: 1, lessons: { 1: { read: 'x', at: 'two' } } })).to, '/lessons/1')
  assert.equal(point(saved({ last: 1, lessons: { 1: { read: 2, at: 'a b/"c' } } })).to, '/lessons/1#a%20b%2F%22c')
})

test('the first-paint script holds the prerendered opening back for exactly the learners the rule calls returning', () => {
  const held = storage => {
    const attributes = new Set()
    const timers = []
    vm.runInNewContext(RETURNING_FIRST_PAINT, {
      localStorage: storage,
      document: { documentElement: { setAttribute: name => attributes.add(name), removeAttribute: name => attributes.delete(name) } },
      setTimeout: run => timers.push(run),
    })
    const before = attributes.has('data-returning')
    timers.forEach(run => run())
    assert.equal(attributes.size, 0, 'the page is never held back for good')
    return before
  }
  const cases = [{}, { last: 14 }, { last: 1, lessons: { 1: { read: 0, at: 'one' } } }, { last: 1, lessons: { 1: { read: 1, at: 'two' } } }, { last: 14, lessons: { 14: { read: 3 } } }, { done: range(8), last: 8 }, { done: range(52), last: 52 }, { done: [99, 'x', null] }, { last: 1, lessons: { 1: { read: 'x' } } }]
  for (const state of cases) assert.equal(held(saved(state)), point(saved(state)).returning, JSON.stringify(state))
  assert.equal(held(memory({ [PREMIUM_PROGRESS_KEY]: '{broken' })), false)
  assert.equal(held({ getItem() { throw new Error('blocked') } }), false)
})
