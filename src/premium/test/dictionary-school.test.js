// The school and messages group. A spelling can carry more than one sense.
// Check each answer through the same four search feeds as the website.
import assert from 'node:assert/strict'
import test from 'node:test'
import { drawExamples, loadDictionaryIndex, readDictionaryEvidence, readDictionarySources, readLessons } from '../../../scripts/lib/dictionary-data.mjs'
import { buildDictionary, searchDictionaryDetailed } from '../lib/course-dictionary.js'
import { ADDED_WORD_LABEL, buildAdditionSearchEntries, withEnglishKeys } from '../lib/dictionary-additions.js'
import { buildCourseWordSearchEntries } from '../lib/dictionary-course-words.js'
import { selectExamples } from '../lib/dictionary-examples.js'
import { plainKey, wordSlug } from '../lib/dictionary-text.js'
import { buildWordListSearchEntries } from '../lib/word-lists.js'

const targets = [
  ['add-0097', 'add', 'tānaki', 'to add (numbers)', 'verb', null],
  ['add-0098', 'arithmetic', 'fika', 'arithmetic', 'noun', null],
  ['add-0099', 'attach', 'fakapipiki', 'to attach (by sticking)', 'verb', null],
  ['add-0100', 'blackboard', 'palakipoe', 'blackboard', 'noun', null],
  ['add-0101', 'complete', 'fakakakato', 'to complete (a task)', 'verb', null],
  ['add-0102', 'count', 'lau', 'to count', 'verb', null],
  ['add-0103', 'desk', 'tesi', 'desk', 'noun', null],
  ['add-0104', 'dictionary', 'tikisinale', 'dictionary', 'noun', null],
  ['add-0105', 'envelope', 'sila', 'envelope', 'noun', null],
  ['add-0106', 'instruct', 'fakahinohino', 'to instruct', 'verb', null],
  ['cw-0360', 'language', 'lea', 'language', 'noun', 4],
  ['cw-0361', 'letter', 'tohi', 'letter (correspondence)', 'noun', 12],
  ['cw-0362', 'message', 'pōpoaki', 'message', 'noun', 49],
  ['add-0107', 'newspaper', 'nusipepa', 'newspaper', 'noun', null],
  ['add-0108', 'page', 'peesi', 'page (in a book)', 'noun', null],
  ['add-0109', 'pen', 'peni', 'pen (for writing)', 'noun', null],
  ['add-0110', 'permission', 'ngofua', 'permission', 'noun', null],
  ['add-0111', 'radio', 'letiō', 'radio (a receiver)', 'noun', null],
  ['add-0112', 'ruler', 'lula', 'ruler (for measuring)', 'noun', null],
  ['add-0113', 'stamp', 'sitapa', 'stamp (for postage)', 'noun', null],
]

const data = readDictionarySources()
const evidence = readDictionaryEvidence()
const index = loadDictionaryIndex()
const entries = withEnglishKeys([
  ...buildDictionary(data.vocabulary), ...buildCourseWordSearchEntries(data.courseWords),
  ...buildWordListSearchEntries(data.wordLists), ...buildAdditionSearchEntries(data.additions),
], data.englishKeys)
const search = q => searchDictionaryDetailed(entries, q)
const ids = q => search(q).matches.map(row => row.id)
const word = id => index.entries.find(e => e.id === id)
const lessons = readLessons()

test('twenty direct English answers lead to exactly the reviewed meanings, with and without marks', () => {
  assert.equal(targets.length, 20)
  for (const [id, query, form, gloss, part, lesson] of targets) {
    const page = index.pageBySlug.get(wordSlug(form))
    const row = page.entries.find(e => e.id === id)
    const english = index.englishBySlug.get(query)
    assert.deepEqual([row.display, row.english, row.partOfSpeech], [form, gloss, part], query)
    assert.equal(search(query).fallback, null)
    assert.equal(ids(query)[0], id)
    assert.equal(english.entries[0], row)
    assert.ok(row.englishPages.some(link => link.path === english.path))
    assert.equal(row.kind, lesson ? 'course-word' : 'added')
    assert.equal(row.lesson?.number ?? null, lesson)
    if (!lesson) assert.deepEqual([row.added.note, row.examples], [ADDED_WORD_LABEL, []])
    const records = (lesson ? evidence.courseWords : evidence.additions).filter(item => item.id === id)
    assert.equal(records.length, 1)
    assert.equal(new Set(records[0].sources.map(cite => cite.split(',')[0])).size, 2)
    for (const typed of new Set([query, form, plainKey(form), form.toUpperCase(), form.normalize('NFD')])) {
      const result = search(typed)
      assert.equal(result.fallback, null)
      const hit = result.matches.find(item => item.id === id)
      assert.ok(hit, typed)
      assert.deepEqual([hit.wordHref, hit.english, hit.href], [page.path, gloss, row.lesson?.href ?? null])
      assert.equal(hit.label, lesson ? 'Lesson ' + lesson : ADDED_WORD_LABEL)
    }
  }
})

test('shared spellings preserve old meanings, and a standalone noun and suffix prefer their own spelling', () => {
  for (const [query, first, second] of [
    ['tānaki', 'book-v0640', 'add-0097'], ['lau', 'book-v0173', 'add-0102'],
    ['lea', 'book-v0059', 'cw-0360'], ['tohi', 'book-v0175', 'cw-0361'],
    ['-ngofua', 'book-v0565', 'add-0110'], ['ngofua', 'add-0110', 'book-v0565'],
  ]) {
    assert.deepEqual(ids(query).slice(0, 2), [first, second])
    assert.equal(word(first).path, word(second).path)
  }
  assert.ok(ids('tohi').includes('add-0061'))
  for (const [query, expected] of [['read', 'book-v0173'], ['gather', 'book-v0640'], ['book', 'book-v0175'],
    ['write', 'book-v0175'], ['speak', 'book-v0059'], ['bill', 'add-0061']]) assert.ok(ids(query).includes(expected), query)
  assert.ok(search('pen').partial.some(item => item.english.includes('petrol')))
  assert.deepEqual(word('add-0113').englishPages.map(link => link.headword).sort(), ['postage stamp', 'stamp'])
  assert.equal(evidence.englishKeys.find(item => item.english === 'postage stamp').row, 'add-0113')
})

test('the first lesson for each sense and the workbook-only message stay distinct', () => {
  const language = word('cw-0360')
  const letter = word('cw-0361')
  const message = word('cw-0362')
  assert.deepEqual([language.lesson.number, language.foundIn, language.examples.length], [4, null, 1])
  const [pair] = language.examples
  assert.equal(pair.kind, 'sentence')
  assert.equal(pair.line, 26)
  assert.equal('*' + pair.tongan + '* ' + pair.english, lessons[4].split('\n')[25])
  assert.equal(pair.tongan.slice(...pair.at), 'lea')
  assert.equal(lessons[12].split('\n')[136], '| *tohi* | book, letter |')
  assert.deepEqual([letter.lesson.number, letter.foundIn, letter.examples], [12, null, []])
  assert.deepEqual([message.foundIn, message.lesson.href, message.examples], ['workbook', '/lessons/49', []])
  assert.equal(search('message').matches[0].foundIn, 'workbook')
  assert.deepEqual(index.pageBySlug.get(message.slug).sameLesson, [])
  assert.ok(index.pages.every(p => p.sameLesson.every(group => group.words.every(link => link.path !== message.path))))
})

test('old examples still belong to their original senses and are never copied to the new ones', () => {
  const pairs = drawExamples()
  for (const [id, lines] of [['book-v0640', [142]], ['book-v0173', [147, 149]], ['book-v0175', [149]], ['cw-0360', [26]]]) {
    assert.deepEqual(pairs[id].map(pair => pair.line), lines, id)
    for (const pair of pairs[id]) assert.equal('*' + pair.tongan + '* ' + pair.english, lessons[word(id).lesson.number].split('\n')[pair.line - 1])
  }
  for (const id of ['add-0097', 'add-0102', 'cw-0361', 'cw-0362']) assert.equal(pairs[id], undefined)
})

test('each overlap needs its exact approved line, both meanings, and only one competing entry', () => {
  for (const [id, peer, n] of [
    ['book-v0640', 'add-0097', 142], ['book-v0173', 'add-0102', 147], ['book-v0173', 'add-0102', 149],
    ['book-v0175', 'cw-0361', 149], ['cw-0360', 'book-v0059', 26],
  ]) {
    const owner = { ...word(id), lesson: word(id).lesson.number }
    const other = { ...word(peer), lesson: word(peer).lesson?.number ?? null }
    const lesson = owner.lesson
    const lines = lessons[lesson].split('\n')
    const rule = { owner: id, meaning: owner.english, other: peer, otherMeaning: other.english, lesson, lines: { [n]: lines[n - 1] } }
    const passes = (rules, rows = [owner, other], text = lines) =>
      !!selectExamples({ rows, lessons: { [lesson]: text.join('\n') }, reviewedOverlaps: rules })[id]?.some(pair => pair.line === n)
    assert.ok(passes([rule]))
    assert.ok(!passes([]))
    for (const changes of [{ other: 'absent' }, { owner: 'absent' }, { meaning: '' }, { otherMeaning: '' }, { lesson: 0 }]) {
      assert.ok(!passes([{ ...rule, ...changes }]))
    }
    assert.ok(!passes([rule], [owner, other, { ...other, id: 'extra' }]))
    const changed = [...lines]
    changed[n - 1] = changed[n - 1].replace('* ', '*  ')
    assert.notEqual(changed[n - 1], lines[n - 1])
    assert.ok(!passes([rule], [owner, other], changed))
    assert.ok(!passes([rule], [owner, other], ['', ...lines]))
  }
})
