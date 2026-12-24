import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { cwd } from 'node:process'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import {
  EXERCISE_STATE_VERSION,
  EXERCISE_STORAGE_KEY,
  clearExerciseState,
  emptyExerciseSnapshot,
  exerciseProgressFromSnapshot,
  initialExerciseSnapshot,
  readExerciseSnapshot,
  readExerciseState,
  validateExerciseSnapshot,
  writeExerciseSnapshot,
} from '../lib/exercise-progress.js'

const app = cwd()
const bookExercises = JSON.parse(fs.readFileSync(path.join(app, 'src/data/book-exercises.json')))
const chapterOne = fs.readFileSync(path.join(app, 'book/Chapter-01.md'), 'utf8')
const chapterOneExercise = bookExercises['1'].find(ex => ex.id === 'ch1-ex4')

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial))
  return {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
  }
}

function text(html) {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#xA0;/g, ' ')
    .replace(/&#x27;|&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/[‘’ʻ]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

test('source-guarded feedback uses the actual solved presentation for before, wrong, and corrected states', async () => {
  const server = await createServer({
    root: cwd(),
    configFile: path.join(cwd(), 'vite.config.js'),
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  })
  try {
    const [{ McqPresentation }, feedbackModule] = await Promise.all([
      server.ssrLoadModule('/src/premium/components/lesson/Exercises.jsx'),
      server.ssrLoadModule('/src/premium/lib/exercise-feedback.js'),
    ])
    const { activeSourceFeedbackFor, sourceFeedbackFor } = feedbackModule
    const item = chapterOneExercise.items[1]

    const before = renderToStaticMarkup(React.createElement(McqPresentation, { item, n: 2 }))
    assert.doesNotMatch(before, /data-source-feedback=/, 'no feedback appears before interaction')

    const wrongTries = ['*ku*']
    const wrongFeedback = activeSourceFeedbackFor(item.id, chapterOneExercise, item, wrongTries)
    const wrong = renderToStaticMarkup(React.createElement(McqPresentation, { item, n: 2, tries: wrongTries, feedback: wrongFeedback, announce: true }))
    assert.match(wrong, /data-source-feedback=""/)
    assert.match(wrong, /role="status"/)
    assert.match(wrong, /aria-live="polite"/)
    assert.match(text(wrong), /Not that one\. Check the English in brackets, then try the other\./)
    assert.match(text(wrong), /ke you \(one person\) ku I/)
    assert.match(wrong, /lang="to"/)
    assert.match(wrong, /<dd[^>]*lang="en"[^>]*>you \(one person\)<\/dd>/)
    const wrongAnnouncement = wrong.match(/<span[^>]*class="answer-feedback-announcement"[^>]*>([\s\S]*?)<\/span>/)[1]
    assert.ok(wrongAnnouncement.includes(wrongFeedback.message))
    assert.match(wrongAnnouncement, /From this lesson\. ke: you \(one person\)\. ku: I\./, 'the lesson-specific mapping is still announced')

    const distinctiveFeedback = { ...wrongFeedback, message: 'Check the English in brackets, then try the other.' }
    const distinctive = renderToStaticMarkup(React.createElement(McqPresentation, { item, n: 2, tries: wrongTries, feedback: distinctiveFeedback, announce: true }))
    const distinctiveAnnouncement = distinctive.match(/<span[^>]*class="answer-feedback-announcement"[^>]*>([\s\S]*?)<\/span>/)[1]
    assert.ok(distinctiveAnnouncement.includes(distinctiveFeedback.message))
    assert.doesNotMatch(distinctiveAnnouncement, /Not that one\./, 'source feedback takes precedence over the generic hint')

    const correctedTries = ['*ku*', '*ke*']
    const correctFeedback = activeSourceFeedbackFor(item.id, chapterOneExercise, item, correctedTries)
    const corrected = renderToStaticMarkup(React.createElement(McqPresentation, { item, n: 2, tries: correctedTries, feedback: correctFeedback }))
    assert.match(corrected, /data-source-feedback=""/, 'panel remains after correction')
    assert.match(text(corrected), /Correct: ke/)
    assert.match(text(corrected), /ke you \(one person\) ku I/)

    for (const sourceItem of chapterOneExercise.items) {
      const firstTry = [sourceItem.options.find(option => option !== sourceItem.correct)]
      assert.ok(sourceFeedbackFor(chapterOneExercise, sourceItem, firstTry), `${sourceItem.id} is explicitly source-verified`)
    }
    assert.equal(activeSourceFeedbackFor('ch1-ex4-1', chapterOneExercise, item, correctedTries), null, 'only the most recently active item shows the source panel')

    const changedItem = { ...item, prompt: `${item.prompt} changed` }
    assert.equal(sourceFeedbackFor(chapterOneExercise, changedItem, wrongTries), null, 'changed item identity falls back')
    assert.equal(sourceFeedbackFor(chapterOneExercise, item, wrongTries, chapterOne.replace('| *ku* | I |', '| *ku* | changed |')), null, 'changed cited mapping falls back')

    const plainExercise = bookExercises['4'].find(ex => ex.id === 'ch4-ex4')
    const plainItem = plainExercise.items[0]
    const plainTries = [plainItem.options.find(option => option !== plainItem.correct)]
    const plainFeedback = activeSourceFeedbackFor(plainItem.id, plainExercise, plainItem, plainTries)
    const plain = renderToStaticMarkup(React.createElement(McqPresentation, { item: plainItem, n: 1, tries: plainTries, feedback: plainFeedback }))
    assert.equal(plainFeedback, null)
    assert.doesNotMatch(plain, /data-source-feedback=/)
    assert.match(text(plain), /Not that one\. Try again\./)
  } finally {
    await server.close()
  }
})

test('visible verdicts are immediate, correction replaces retry, and only fresh interaction is announced', async () => {
  const server = await createServer({
    root: cwd(),
    configFile: path.join(cwd(), 'vite.config.js'),
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  })
  try {
    const { McqPresentation } = await server.ssrLoadModule('/src/premium/components/lesson/Exercises.jsx')
    const item = bookExercises['3'].find(ex => ex.id === 'ch3-ex4').items[1]
    const wrongOptions = item.options.filter(option => option !== item.correct)
    const render = (tries, announce = true) => renderToStaticMarkup(React.createElement(McqPresentation, { item, n: 2, tries, announce }))
    const status = html => html.match(/<span[^>]*class="answer-feedback-announcement"[^>]*>([\s\S]*?)<\/span>/)?.[1]
    const before = render([])
    assert.doesNotMatch(before, /data-answer-feedback=/)
    assert.equal(status(before), '', 'live region exists empty before interaction')

    const wrong = render([wrongOptions[0]])
    assert.match(wrong, /data-answer-feedback="wrong"/)
    assert.match(wrong, /<strong>Not quite<\/strong>/)
    assert.match(status(wrong), /Question 2\. Attempt 1\. Not quite\./)
    assert.match(text(wrong), /Not that one\. Try again\./)

    const wrongAgain = render(wrongOptions.slice(0, 2))
    assert.match(status(wrongAgain), /Attempt 2/, 'another wrong answer changes the announcement')
    assert.notEqual(status(wrongAgain), status(wrong))

    for (const tries of [[item.correct], [wrongOptions[0], item.correct]]) {
      const correct = render(tries)
      assert.match(correct, /data-answer-feedback="correct"/)
      assert.match(correct, /<strong>Correct<\/strong>/)
      assert.doesNotMatch(correct, /Not quite|Not that one/)
      assert.doesNotMatch(correct.match(/<div[^>]*data-answer-feedback="correct"[^>]*>/)[0], /style=|opacity/, 'result has no initial fade or delayed animation')
      const restored = render(tries, false)
      assert.match(restored, /data-answer-feedback="correct"/, 'restored result is still visible')
      assert.equal(status(restored), '', 'restored work is not pushed into the live region')
    }
    assert.equal(status(render([wrongOptions[0]], false)), '', 'restored wrong attempts are also quiet')
  } finally {
    await server.close()
  }
})

test('versioned storage retains MCQ tries and derives first-attempt state from tries', () => {
  const storage = memoryStorage()
  const item = chapterOneExercise.items[0]
  const wrong = item.options.find(option => option !== item.correct)
  const snapshot = emptyExerciseSnapshot(chapterOneExercise)

  snapshot.items[item.id] = { kind: 'mcq', tries: [wrong] }
  assert.equal(writeExerciseSnapshot(chapterOneExercise, snapshot, storage), true)
  assert.deepEqual(initialExerciseSnapshot(chapterOneExercise, false, storage).items[item.id].tries, [wrong], 'end exercise initializes from its validated saved snapshot')
  assert.deepEqual(initialExerciseSnapshot(chapterOneExercise, true, storage).items, {}, 'compact Quick Practice initializes session-only')
  assert.deepEqual(readExerciseSnapshot(chapterOneExercise, storage).items[item.id].tries, [wrong], 'unsolved wrong try persists')
  assert.deepEqual(readExerciseState(chapterOneExercise, storage), { state: {}, total: 5 }, 'unsolved try is not answered')

  snapshot.items[item.id] = { kind: 'mcq', tries: [wrong, item.correct] }
  writeExerciseSnapshot(chapterOneExercise, snapshot, storage)
  assert.equal(readExerciseState(chapterOneExercise, storage).state[item.id], false, 'later correction derives false first-attempt state')

  const firstTryStorage = memoryStorage()
  const firstTry = emptyExerciseSnapshot(chapterOneExercise)
  firstTry.items[item.id] = { kind: 'mcq', tries: [item.correct] }
  writeExerciseSnapshot(chapterOneExercise, firstTry, firstTryStorage)
  assert.equal(readExerciseState(chapterOneExercise, firstTryStorage).state[item.id], true, 'first correct try derives true state')

  const duplicate = emptyExerciseSnapshot(chapterOneExercise)
  duplicate.items[item.id] = { kind: 'mcq', tries: [wrong, wrong] }
  duplicate.items[chapterOneExercise.items[1].id] = { kind: 'mcq', tries: [chapterOneExercise.items[1].correct] }
  const validated = validateExerciseSnapshot(chapterOneExercise, duplicate)
  assert.equal(validated.items[item.id], undefined, 'invalid item drops independently')
  assert.ok(validated.items[chapterOneExercise.items[1].id], 'valid sibling item remains')

  const correctThenWrong = emptyExerciseSnapshot(chapterOneExercise)
  correctThenWrong.items[item.id] = { kind: 'mcq', tries: [item.correct, wrong] }
  assert.equal(validateExerciseSnapshot(chapterOneExercise, correctThenWrong).items[item.id], undefined, 'correct option is valid only as the last unique try')
})

test('reveal and matching snapshots validate, report callback parity, and clear matching reset state', () => {
  const revealExercise = Object.values(bookExercises).flat().find(ex => !['mcq', 'matching'].includes(ex.type))
  const revealItem = revealExercise.items[0]
  const reveal = emptyExerciseSnapshot(revealExercise)
  reveal.items[revealItem.id] = { kind: 'reveal', open: true, self: null }
  assert.deepEqual(exerciseProgressFromSnapshot(revealExercise, reveal).state, {}, 'open reveal is not answered before self-check')
  reveal.items[revealItem.id] = { kind: 'reveal', open: true, self: false }
  assert.equal(exerciseProgressFromSnapshot(revealExercise, reveal).state[revealItem.id], false)
  reveal.items[revealItem.id] = { kind: 'reveal', open: true, self: true }
  assert.equal(exerciseProgressFromSnapshot(revealExercise, reveal).state[revealItem.id], true)
  reveal.items[revealItem.id] = { kind: 'reveal', open: false, self: true }
  assert.equal(validateExerciseSnapshot(revealExercise, reveal).items[revealItem.id], undefined, 'self-check without reveal is rejected')

  const matching = Object.values(bookExercises).flat().find(ex => ex.type === 'matching')
  const matchingStorage = memoryStorage()
  const matched = emptyExerciseSnapshot(matching)
  for (const item of matching.items.slice(0, 2)) matched.items[item.id] = { kind: 'matching', matched: true }
  matched.items.unknown = { kind: 'matching', matched: true }
  assert.equal(writeExerciseSnapshot(matching, matched, matchingStorage), true)
  const stored = readExerciseSnapshot(matching, matchingStorage)
  assert.deepEqual(Object.keys(stored.items), matching.items.slice(0, 2).map(item => item.id), 'matching ids are limited to the current source set')
  assert.deepEqual(readExerciseState(matching, matchingStorage), exerciseProgressFromSnapshot(matching, stored), 'read helper and callback payload use one validator')

  assert.equal(clearExerciseState(matching, matchingStorage), true)
  assert.deepEqual(readExerciseState(matching, matchingStorage), { state: {}, total: matching.items.length }, 'matching reset clears saved and reported state')
})

test('malformed, mismatched, server, blocked, and quota storage fail closed', () => {
  const malformed = memoryStorage({ [EXERCISE_STORAGE_KEY]: '{bad json' })
  assert.deepEqual(readExerciseState(chapterOneExercise, malformed), { state: {}, total: 5 })

  const nonobject = memoryStorage({ [EXERCISE_STORAGE_KEY]: JSON.stringify([]) })
  assert.deepEqual(readExerciseState(chapterOneExercise, nonobject), { state: {}, total: 5 })

  const storage = memoryStorage()
  const snapshot = emptyExerciseSnapshot(chapterOneExercise)
  snapshot.items[chapterOneExercise.items[0].id] = { kind: 'mcq', tries: [chapterOneExercise.items[0].correct] }
  writeExerciseSnapshot(chapterOneExercise, snapshot, storage)
  const changedExercise = {
    ...chapterOneExercise,
    items: chapterOneExercise.items.map((item, index) => index === 0 ? { ...item, answer: `${item.answer} changed` } : item),
  }
  assert.deepEqual(readExerciseState(changedExercise, storage), { state: { [chapterOneExercise.items[0].id]: true }, total: 5 }, 'a corrected explanation keeps the answer to the same question')

  const blocked = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') }, removeItem: () => { throw new Error('blocked') } }
  assert.deepEqual(readExerciseState(chapterOneExercise, blocked), { state: {}, total: 5 })
  assert.equal(writeExerciseSnapshot(chapterOneExercise, snapshot, blocked), false)
  assert.equal(clearExerciseState(chapterOneExercise, blocked), false)

  assert.equal(EXERCISE_STATE_VERSION, 1)
  assert.equal(EXERCISE_STORAGE_KEY, 'lft-premium-exercises-v1')
  assert.deepEqual(readExerciseState(chapterOneExercise, null), { state: {}, total: 5 }, 'explicit absent or server storage is empty')
})

// The course corrections of 2026-12-24: a saved answer stays wherever the question is still the same question.
test('answers saved before a correction carry over question by question', () => {
  const saved = (ex, items) => {
    const storage = memoryStorage()
    writeExerciseSnapshot(ex, { ...emptyExerciseSnapshot(ex), items }, storage)
    return storage
  }
  const mcq = { id: 'x-ex1', type: 'mcq', items: [
    { id: 'x-ex1-1', prompt: "*Na'á ku ___ kolo.* (to)", options: ['ki', 'mei', "'i"], correct: 'ki', answer: '*ki*' },
    { id: 'x-ex1-2', prompt: 'Pick the word for water.', options: ['vai', 'ika'], correct: 'vai', answer: '*vai*' },
    { id: 'x-ex1-3', prompt: 'Which one is dry land?', options: ['tahi', 'fonua'], correct: 'fonua', answer: '*fonua*' },
  ] }
  const store = saved(mcq, {
    'x-ex1-1': { kind: 'mcq', tries: ['mei', 'ki'] },
    'x-ex1-2': { kind: 'mcq', tries: ['vai'] },
    'x-ex1-3': { kind: 'mcq', tries: ['tahi', 'fonua'] },
  })
  const corrected = { ...mcq, items: [
    { ...mcq.items[0], alsoCorrect: ['mei'] },
    { ...mcq.items[1], prompt: 'Pick the word for salt water at the beach.', options: ['tahi', 'ika'], correct: 'tahi' },
    { ...mcq.items[2], prompt: 'Which one is the dry land?' },
  ] }
  const after = readExerciseSnapshot(corrected, store)
  assert.deepEqual(after.items['x-ex1-1'].tries, ['mei'], 'an option that is right today counts from the try that chose it')
  assert.equal(after.items['x-ex1-2'], undefined, 'a different question starts fresh')
  assert.deepEqual(after.items['x-ex1-3'].tries, ['tahi', 'fonua'], 'a reworded question keeps its tries')
  assert.deepEqual(readExerciseState(corrected, store).state, { 'x-ex1-1': true, 'x-ex1-3': false })

  const typed = { id: 'x-ex2', type: 'translate_to_tongan', items: [
    { id: 'x-ex2-1', prompt: 'We went.', answer: "*Na'a mau ō.*" },
    { id: 'x-ex2-2', prompt: 'They sang.', answer: "*Na'a nau hiva.*" },
    { id: 'x-ex2-3', prompt: 'It is sunny.', answer: "*'Oku lā'ā.*" },
    { id: 'x-ex2-4', prompt: 'I drank.', answer: "*Na'á ku inu.*" },
  ] }
  const self = Object.fromEntries(typed.items.map(item => [item.id, { kind: 'reveal', open: true, self: true }]))
  const typedStore = saved(typed, self)
  const typedCorrected = { ...typed, items: [
    { ...typed.items[0], prompt: 'We (three or more, not including you) went.' },
    { ...typed.items[1], answer: "*Na'a nau hiva.* (or *Na'a nau hiva kinautolu.*)" },
    { ...typed.items[2], answer: "*'Oku la'ā.*" },
  ] }
  assert.deepEqual(Object.keys(readExerciseSnapshot(typedCorrected, typedStore).items), ['x-ex2-1', 'x-ex2-2'],
    'the same answer, or one with another right answer added, stands; a corrected answer is asked again, and a removed question is dropped')

  const broken = saved(typed, self)
  const root = JSON.parse(broken.getItem(EXERCISE_STORAGE_KEY))
  root.sets['x-ex2'].signature = 'not a set'
  broken.setItem(EXERCISE_STORAGE_KEY, JSON.stringify(root))
  assert.deepEqual(readExerciseSnapshot(typedCorrected, broken).items, {}, 'an unreadable record gives a fresh set, never an error')
})

test('completed prompts show the selected form in context without changing the buttons', async () => {
  const server = await createServer({ root: app, server: { middlewareMode: true, hmr: false }, logLevel: 'silent' })
  try {
    const { McqPresentation } = await server.ssrLoadModule('/src/premium/components/lesson/Exercises.jsx')
    const { genericMcqHint } = await server.ssrLoadModule('/src/premium/lib/exercise-feedback.js')
    const items = new Map(Object.values(bookExercises).flat().flatMap(ex => ex.items.map(item => [item.id, item])))
    const cases = [
      ['ch2-ex3-1', 'ku', "Na'á ku"], ['ch2-ex3-3', 'u', 'Té u'],
      ['ch2-ex3-4', 'u', 'Kuó u'], ['ch2-ex3-6', 'ku', "Na'á ku"],
      ...[2, 4, 6, 8, 10].map(n => ['ch11-ex5-' + n, 'fē', 'feé']),
      ['ch24-ex5-2', 'pea', 'peá u'], ['ch24-ex5-2', "'o", "'o u"],
      ['ch38-ex3-2', "na'a", "mai na'á ke"], ['ch38-ex3-2', "telia na'a", "mai telia na'á ke"],
      ['ch24-ex5-1', 'pea', 'pea hiva'], ['ch38-ex3-5', "na'a", "na'a mou"],
    ]
    for (const [id, choice, expected] of cases) {
      const item = items.get(id)
      const render = tries => renderToStaticMarkup(React.createElement(McqPresentation, { item, n: 1, tries }))
      const prompt = html => text(html.match(/<p class="xi-prompt">([\s\S]*?)<\/p>/)[1])
      assert.ok(!prompt(render([])).includes(expected), id)
      const solved = render(['*' + choice + '*'])
      assert.ok(prompt(solved).includes(expected), id + ' ' + prompt(solved))
      const marked = solved.match(/<button class="opt\s+is-right"[^>]*>([\s\S]*?)<\/button>/)
      assert.equal(text(marked[1]).replace('✓', '').trim(), choice)
    }
    for (const id of ['ch42-ex3-2', 'ch42-ex3-3', 'ch38-ex4-1', 'ch38-ex4-2', 'ch38-ex4-3', 'ch38-ex4-5', 'ch11-ex5-2']) {
      assert.equal(genericMcqHint(items.get(id)), 'Not that one. Try again.')
    }
    assert.match(genericMcqHint(items.get('ch1-ex4-2')), /English in brackets/)
  } finally {
    await server.close()
  }
})
