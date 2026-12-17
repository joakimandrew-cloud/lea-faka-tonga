// Land and weather. Exercise both directions, the ordinary unmarked keyboard and
// existing lesson examples through the same search feeds as the dictionary.
import assert from 'node:assert/strict'
import test from 'node:test'
import { drawExamples, loadDictionaryIndex, readLessons, readDictionaryEvidence, readDictionarySources } from '../../../scripts/lib/dictionary-data.mjs'
import { buildDictionary, searchDictionaryDetailed } from '../lib/course-dictionary.js'
import { ADDED_WORD_LABEL, buildAdditionSearchEntries, withEnglishKeys } from '../lib/dictionary-additions.js'
import { buildCourseWordSearchEntries } from '../lib/dictionary-course-words.js'
import { selectExamples } from '../lib/dictionary-examples.js'
import { englishSlug, plainKey, wordSlug } from '../lib/dictionary-text.js'
import { buildWordListSearchEntries } from '../lib/word-lists.js'

const cases = [
  ['cw-0363', 'sun', 'laʻā', 'sun', 'noun'],
  ['cw-0364', 'moon', 'māhina', 'moon', 'noun'],
  ['add-0134', 'cloud', 'ʻao', 'cloud (in the sky)', 'noun'],
  ['add-0135', 'thunder', 'mana', 'thunder', 'noun'],
  ['add-0136', 'lightning', 'ʻuhila', 'lightning', 'noun'],
  ['add-0137', 'wet', 'viku', 'wet (soaked all over)', 'adjective'],
  ['add-0138', 'dry', 'mōmoa', 'dry (free of moisture)', 'adjective'],
  ['add-0139', 'drought', 'laʻalaʻā', 'drought (a long time with little rain)', 'noun'],
  ['add-0140', 'mud', 'pelepela', 'mud', 'noun'],
  ['add-0141', 'river', 'vaitafe', 'river, stream', 'noun'],
  ['cw-0365', 'island', 'motu', 'island', 'noun'],
  ['add-0142', 'mountain', 'moʻunga', 'mountain', 'noun'],
  ['add-0143', 'valley', 'teleʻa', 'valley', 'noun'],
  ['add-0144', 'sand', 'ʻoneʻone', 'sand', 'noun'],
  ['add-0145', 'earthquake', 'mofuike', 'earthquake', 'noun'],
  ['add-0146', 'forest', 'vaotā', 'forest', 'noun'],
  ['add-0147', 'grass', 'musie', 'grass (as on a lawn)', 'noun'],
  ['add-0148', 'climb', 'kaka', 'to climb', 'verb'],
  ['add-0149', 'parrot', 'kakā', 'parrot', 'noun'],
  ['add-0150', 'flying fox', 'peka', 'flying fox, bat (animal)', 'noun'],
]
const index = loadDictionaryIndex()
const evidence = readDictionaryEvidence()
const data = readDictionarySources()
const entries = withEnglishKeys([
  ...buildDictionary(data.vocabulary), ...buildCourseWordSearchEntries(data.courseWords),
  ...buildWordListSearchEntries(data.wordLists), ...buildAdditionSearchEntries(data.additions),
], data.englishKeys)
const search = query => searchDictionaryDetailed(entries, query)
const ids = query => search(query).matches.map(row => row.id)
const word = id => index.entries.find(entry => entry.id === id)
const english = query => index.englishBySlug.get(englishSlug(query))

const lessons = readLessons()
const usedIn = new Map([['cw-0363', 14], ['cw-0364', 41], ['cw-0365', 38]])

test('all 20 land and weather meanings have direct results, precise links and distinct supporting works', () => {
  assert.equal(cases.length, 20)
  assert.equal(new Set(cases.map(([, q]) => q)).size, 20)
  for (const [id, query, form, gloss, pos] of cases) {
    const row = word(id)
    const number = usedIn.get(id)
    assert.deepEqual([row.display, row.english, row.partOfSpeech, row.examples], [form, gloss, pos, []], query)
    if (number) {
      assert.deepEqual([row.kind, row.lesson.number, row.foundIn], ['course-word', number, query === 'sun' ? 'workbook' : null])
    } else {
      assert.deepEqual([row.kind, row.added.note, row.lesson], ['added', ADDED_WORD_LABEL, null])
    }
    const references = (number ? evidence.courseWords : evidence.additions).filter(item => item.id === id)
    assert.equal(references.length, 1)
    const works = references[0].sources.map(s => s.split(',')[0])
    assert.equal(new Set(works).size, ['sun', 'river', 'island', 'flying fox'].includes(query) ? 3 : 2)
    assert.equal(works.length, new Set(works).size)
    assert.equal(ids(query)[0], id)
    assert.equal(english(query).entries[0], row)
    assert.ok(row.englishPages.some(link => link.path === english(query).path))
    const page = index.pageBySlug.get(wordSlug(form))
    assert.ok(page.entries.includes(row))
    for (const typed of new Set([query, form, plainKey(form), form.toUpperCase(), form.normalize('NFD'), form.replaceAll('ʻ', "'")])) {
      const result = search(typed)
      assert.equal(result.fallback, null, typed)
      const hit = result.matches.find(item => item.id === id)
      assert.ok(hit, typed)
      assert.deepEqual([hit.wordHref, hit.english, hit.href, hit.label], [
        page.path, gloss, number ? '/lessons/' + number : null, number ? 'Lesson ' + number : ADDED_WORD_LABEL,
      ])
    }
  }
})

test('plain forms share an address while marked spellings and earlier meanings stay distinct', () => {
  for (const [slug, first, second, q1, q2] of [
    ['laa', 'book-v0097', 'cw-0363', 'sunny', 'sun'],
    ['mahina', 'book-v0193', 'cw-0364', 'month', 'moon'],
    ['motu', 'book-v0259', 'cw-0365', 'be severed', 'island'],
    ['uhila', 'add-0088', 'add-0136', 'electricity', 'lightning'],
    ['kaka', 'add-0148', 'add-0149', 'climb', 'parrot'],
  ]) {
    assert.deepEqual(ids(slug), [first, second], slug)
    assert.deepEqual(index.pageBySlug.get(slug).entries.map(row => row.id), [first, second])
    assert.equal(ids(q1)[0], first)
    assert.equal(ids(q2)[0], second)
    assert.equal(english(q1).entries[0], word(first))
    assert.equal(english(q2).entries[0], word(second))
  }
  for (const q of ['laʻā', "la'ā"]) assert.equal(ids(q)[0], 'cw-0363')
  assert.equal(ids('lāʻā')[0], 'book-v0097')
  assert.deepEqual(ids('laʻalaʻā'), ['add-0139'])
  assert.deepEqual(ids('laalaa'), ['add-0139'])
  assert.deepEqual(ids('kakā'), ['add-0149', 'add-0148'])
  assert.deepEqual(index.pageBySlug.get('kaka').words, ['kaka', 'kakā'])
  assert.ok(!entries.some(r => r.tongan === 'kākā'), 'the separate sense of deceive is outside this group')
})

test('the three alternate English lookups find the same senses and the same pages', () => {
  for (const [q, id] of [['stream', 'add-0141'], ['lawn grass', 'add-0147']]) {
    assert.deepEqual(ids(q), [id])
    assert.equal(search(q).fallback, null)
    assert.equal(english(q).entries[0], word(id))
    assert.equal(search(q).matches[0].wordHref, word(id).path)
  }
  // The animal remains the original English entry. Search also finds the cricket bat.
  assert.deepEqual(ids('bat'), ['add-0163', 'add-0150'])
  assert.equal(search('bat').fallback, null)
  assert.deepEqual(english('bat').entries.map(entry => entry.id), ['add-0150', 'add-0163'])
  assert.equal(search('bat').matches[1].wordHref, word('add-0150').path)
})

test('the sun credits its workbook, the moon and island credit the printed lesson, with no borrowed examples', () => {
  const sun = word('cw-0363')
  assert.deepEqual([sun.foundIn, sun.lesson.href, sun.examples], ['workbook', '/lessons/14', []])
  assert.equal(search('sun').matches[0].foundIn, 'workbook')
  assert.ok(index.pages.every(p => p.sameLesson.every(group => group.words.every(link => link.path !== sun.path || group.lesson?.number !== 14))))
  assert.match(lessons[41].split('\n')[92], /māhina.*moon/)
  assert.match(lessons[38].split('\n')[49], /motú\.\* May you all be happy on our little island\./)
  const pairs = drawExamples()
  for (const [id, n] of [['book-v0097', 104], ['book-v0193', 169]]) {
    const [example] = pairs[id]
    assert.deepEqual(pairs[id].map(pair => pair.line), [n])
    assert.equal('*' + example.tongan + '* ' + example.english, lessons[word(id).lesson.number].split('\n')[n - 1])
  }
  for (const [id] of cases) assert.equal(pairs[id], undefined)
})

test('only the exact reviewed month question survives the new overlap with moon', () => {
  const a = { ...word('book-v0193'), lesson: 11 }
  const b = { ...word('cw-0364'), lesson: 41 }
  const lines = lessons[11].split('\n')
  const rule = { owner: a.id, meaning: 'month', other: b.id, otherMeaning: 'moon', lesson: 11, lines: { 169: lines[168] } }
  const saved = (overrides = {}, rows = [a, b], text = lines) => selectExamples({
    rows, lessons: { 11: text.join('\n') }, reviewedOverlaps: [{ ...rule, ...overrides }],
  })[a.id]?.some(pair => pair.line === 169)
  assert.ok(saved())
  for (const changes of [{ meaning: '' }, { otherMeaning: '' }, { other: 'absent' }, { lesson: 0 }, { lines: {} }]) {
    assert.ok(!saved(changes))
  }
  assert.ok(!saved({}, [a, b, { ...b, id: 'extra' }]))
  const changed = [...lines]
  changed[168] = lines[168].replace('* ', '*  ')
  assert.notEqual(changed[168], lines[168])
  assert.ok(!saved({}, [a, b], changed))
})
