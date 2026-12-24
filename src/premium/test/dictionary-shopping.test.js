import assert from 'node:assert/strict'
import test from 'node:test'
import { drawExamples, loadDictionaryIndex, readDictionarySources, readLessons } from '../../../scripts/lib/dictionary-data.mjs'
import { buildDictionary, searchDictionaryDetailed } from '../lib/course-dictionary.js'
import { ADDED_WORD_LABEL, buildAdditionSearchEntries, withEnglishKeys } from '../lib/dictionary-additions.js'
import { buildCourseWordSearchEntries } from '../lib/dictionary-course-words.js'
import { selectExamples } from '../lib/dictionary-examples.js'
import { englishSlug, plainKey, wordSlug } from '../lib/dictionary-text.js'
import { buildWordListSearchEntries } from '../lib/word-lists.js'

const target = [
  ['add-0058', 'customer', 'kasitomā', 'customer'],
  ['add-0059', 'shop assistant', 'faifakatau', 'salesperson (in a shop), shop assistant'],
  ['add-0060', 'bag', 'kato', 'bag'],
  ['add-0061', 'bill', 'tohi moʻua', 'bill (an account to pay)'],
  ['add-0062', 'beef', 'pulu', 'beef'],
  ['add-0063', 'taro leaves', 'lū', 'taro leaves (for cooking)'],
  ['add-0064', 'onion', 'onioni', 'onion'],
  ['add-0065', 'tomato', 'temata', 'tomato'],
  ['add-0066', 'pineapple', 'fainā', 'pineapple'],
  ['add-0067', 'coconut scraper', 'hakalo', 'coconut scraper (tool for grating)'],
  ['add-0068', 'peel', 'tele', 'to peel (using a knife)'],
  ['add-0069', 'grate', 'vau', 'to grate (in coarse shreds)'],
  ['add-0070', 'mix', 'fio', 'to mix (e.g. ingredients)'],
  ['add-0071', 'boil', 'fakalili', 'to boil (a liquid)'],
  ['add-0072', 'oven', 'ʻumu', 'oven (in the ground), earth oven'],
  ['add-0073', 'pepper', 'pepa', 'pepper (seasoning)'],
  ['add-0074', 'sweet', 'melie', 'sweet (taste)'],
  ['add-0075', 'sour', 'mahi', 'sour (taste)'],
]

const index = loadDictionaryIndex()
const data = readDictionarySources()
const entries = withEnglishKeys([
  ...buildDictionary(data.vocabulary),
  ...buildCourseWordSearchEntries(data.courseWords),
  ...buildWordListSearchEntries(data.wordLists),
  ...buildAdditionSearchEntries(data.additions),
], data.englishKeys)
const search = query => searchDictionaryDetailed(entries, query)
const ids = rows => rows.map(row => row.id)

test('market and kitchen searches lead to each new meaning from English and directly from Tongan', () => {
  for (const [id, query, tongan, english] of target) {
    const page = index.pageBySlug.get(wordSlug(tongan))
    const word = page.entries.find(row => row.id === id)
    assert.deepEqual([word.display, word.english, word.kind, word.lesson, word.examples], [tongan, english, 'added', null, []], id)
    const head = index.englishBySlug.get(englishSlug(query))
    assert.equal(head.entries[0], word, query)
    assert.ok(word.englishPages.some(link => link.path === head.path), query)
    assert.equal(search(query).matches[0].id, id, query)
    for (const spelling of new Set([query, tongan, plainKey(tongan), tongan.replaceAll('ʻ', "'")])) {
      const result = search(spelling)
      assert.equal(result.fallback, null, spelling)
      const hit = result.matches.find(row => row.id === id)
      assert.ok(hit, spelling)
      assert.deepEqual([hit.wordHref, hit.english, hit.href, hit.label], [page.path, english, null, ADDED_WORD_LABEL], spelling)
    }
  }
  for (const [query, id] of [['salesperson', 'add-0059'], ['earth oven', 'add-0072']]) {
    assert.equal(search(query).matches[0].id, id)
    assert.equal(index.englishBySlug.get(englishSlug(query)).entries[0].id, id)
  }
})

test('established meanings remain distinct even when a spelling or a search term is shared', () => {
  for (const [query, expected] of [
    ['kato', ['book-v0161', 'add-0060']],
    ['pulu', ['book-v0333', 'add-0062', 'wl-colour-003']],
    ['pulū', ['wl-colour-003', 'book-v0333', 'add-0062']],
    ['pepa', ['book-v0662', 'add-0073']],
    ['mata', ['book-v0498', 'wl-body-012', 'book-v0424']],
    ['matā', ['book-v0424', 'book-v0498', 'wl-body-012']],
    ['sweet', ['add-0074', 'book-v0190']],
  ]) assert.deepEqual(ids(search(query).matches).slice(0, expected.length), expected, query)
  for (const [query, previous] of [
    ['basket', 'book-v0161'], ['cow', 'book-v0333'], ['blue', 'wl-colour-003'],
    ['paper', 'book-v0662'], ['front', 'book-v0498'], ['eyes', 'wl-body-012'], ['face', 'wl-body-012'],
    ['watch', 'book-v0611'], ['sweet potato', 'book-v0190'], ['replace', 'book-v0593'], ['fetongi', 'book-v0593'],
  ]) {
    const answers = ids(search(query).matches)
    assert.ok(answers.includes(previous), query)
    assert.ok(!target.some(([id]) => answers.includes(id)), query)
  }
  assert.equal(search('sweet potato').matches[0].id, 'book-v0190')
})

test('the reviewed Lesson 46 example stays with paper alone and requires the exact line and meanings', () => {
  const [paper, pepper] = index.pageBySlug.get('pepa').entries
  assert.deepEqual([paper.id, paper.lesson.number, pepper.id, pepper.examples], ['book-v0662', 46, 'add-0073', []])
  const lines = readLessons()[46].split('\n')
  const pair = drawExamples()[paper.id]
  assert.deepEqual(pair, [{ tongan: "la'i pepa", english: 'a sheet/piece of paper', line: 121, kind: 'phrase', at: [5, 9] }])
  assert.equal(paper.examples[0].display, 'laʻi pepa')
  const owner = { id: paper.id, tongan: paper.tongan, english: paper.english, lesson: 46 }
  const other = { id: pepper.id, tongan: pepper.tongan, english: pepper.english, lesson: null }
  const rule = {
    owner: owner.id, meaning: owner.english, other: other.id, otherMeaning: other.english,
    lesson: 46, lines: { 121: lines[120] },
  }
  const retained = (rules, rows = [owner, other], printed = lines) => {
    const got = selectExamples({ rows, lessons: { 46: printed.join('\n') }, reviewedOverlaps: rules })
    return got[paper.id]?.some(item => item.line === 121) || false
  }
  assert.ok(retained([rule]))
  assert.equal(retained([]), false)
  for (const change of [{ lesson: 45 }, { otherMeaning: 'pepper' }, { meaning: 'a sheet of paper' }, { other: 'third' }]) {
    assert.equal(retained([{ ...rule, ...change }]), false)
  }
  assert.equal(retained([rule], [owner, other, { ...other, id: 'third' }]), false)
  assert.equal(retained([rule], [owner, other], lines.with(120, lines[120].replace('piece', 'piece '))), false)
})
