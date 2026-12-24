import assert from 'node:assert/strict'
import test from 'node:test'
import { drawExamples, loadDictionaryIndex, readDictionaryEvidence, readDictionarySources, readLessons } from '../../../scripts/lib/dictionary-data.mjs'
import { buildDictionary, searchDictionaryDetailed } from '../lib/course-dictionary.js'
import { ADDED_WORD_LABEL, buildAdditionSearchEntries, withEnglishKeys } from '../lib/dictionary-additions.js'
import { buildCourseWordSearchEntries } from '../lib/dictionary-course-words.js'
import { selectExamples } from '../lib/dictionary-examples.js'
import { englishSlug, plainKey, wordSlug } from '../lib/dictionary-text.js'
import { buildWordListSearchEntries } from '../lib/word-lists.js'

const target = [
  ['add-0040', 'left', 'toʻohema', 'left (side)'],
  ['add-0041', 'right', 'toʻomataʻu', 'right (side)'],
  ['add-0042', 'straight ahead', 'hangatonu', 'straight ahead'],
  ['add-0043', 'corner', 'tuliki', 'corner'],
  ['add-0044', 'lost', 'hē', 'lost (to lose your way)'],
  ['add-0045', 'drive', 'fakaʻuli', 'to drive (a vehicle)'],
  ['add-0046', 'taxi', 'tekisī', 'taxi'],
  ['add-0047', 'petrol', 'penisini', 'petrol, gasoline'],
  ['add-0048', 'fare', 'totongi', 'fare (the cost of a journey)'],
  ['add-0049', 'ticket', 'tikite', 'ticket (for a journey)'],
  ['add-0050', 'airport', 'malaʻe vakapuna', 'airport'],
  ['add-0051', 'wharf', 'uafu', 'wharf, pier (for boats)'],
  ['add-0052', 'map', 'mape', 'map'],
  ['add-0053', 'hour', 'houa', 'hour'],
  ['add-0054', 'watch', 'uasi', 'watch (for telling the time)'],
  ['cw-0359', 'restaurant', 'fale kai', 'restaurant'],
  ['add-0055', 'bank', 'pangikē', 'bank (for money)'],
  ['add-0056', 'police station', 'fale polisi', 'police station'],
  ['add-0057', 'telephone', 'telefoni', 'telephone, phone'],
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

test('each travel question has a direct answer, an English page and a Tongan page with the same meaning', () => {
  for (const [id, query, tongan, english] of target) {
    const page = index.pageBySlug.get(wordSlug(tongan))
    const word = page.entries.find(row => row.id === id)
    assert.deepEqual([word.display, word.english], [tongan, english], query)
    const head = index.englishBySlug.get(englishSlug(query))
    assert.ok(head.entries.includes(word), query)
    assert.ok(word.englishPages.some(link => link.path === head.path), query)
    for (const spelling of new Set([query, tongan, plainKey(tongan), tongan.replaceAll('ʻ', "'")])) {
      const result = search(spelling)
      assert.equal(result.fallback, null, spelling)
      const hit = result.matches.find(row => row.id === id)
      assert.ok(hit, spelling)
      assert.deepEqual([hit.wordHref, hit.english], [page.path, english], spelling)
      if (spelling === query && !['right', 'watch'].includes(query)) assert.equal(result.matches[0], hit, query)
      if (id === 'cw-0359') {
        assert.deepEqual([word.kind, word.lesson.number, hit.href], ['course-word', 6, '/lessons/6'])
      } else {
        assert.deepEqual([word.kind, word.lesson, hit.href, hit.label, word.examples], ['added', null, null, ADDED_WORD_LABEL, []])
      }
    }
  }
  for (const [term, id] of [['gasoline', 'add-0047'], ['pier', 'add-0051'], ['phone', 'add-0057']]) {
    assert.equal(search(term).matches[0].id, id)
    assert.ok(ids(index.englishBySlug.get(term).entries).includes(id))
  }
})

test('direction, timepiece, lost and fare coexist with earlier answers and stay distinct', () => {
  for (const [query, previous, added] of [
    ['right', ['book-v0312', 'cw-0074'], 'add-0041'],
    ['watch', ['book-v0611', 'cw-0236'], 'add-0054'],
  ]) {
    const rows = ids(search(query).matches)
    assert.deepEqual(rows.slice(0, previous.length + 1), [...previous, added])
    assert.deepEqual(ids(index.englishBySlug.get(query).entries).sort(), [...previous, added].sort())
  }
  assert.deepEqual(index.pageBySlug.get('he').entries.map(row => [row.display, row.english]), [
    ['he', "the (after 'i, ki, mei and 'e)"], ['hē', 'over there, or wherever the speaker points (near or far)'], ['hē', 'lost (to lose your way)'],
  ])
  assert.deepEqual(index.pageBySlug.get('totongi').entries.map(row => [row.partOfSpeech, row.english]), [
    ['verb', 'pay'], ['noun', 'fare (the cost of a journey)'],
  ])
  assert.equal(search('correct').matches.some(row => row.id === 'add-0041'), false)
  assert.equal(search('over there').matches.some(row => row.id === 'add-0044'), false)
  assert.equal(search('pay').matches.some(row => row.id === 'add-0048'), false)
  assert.equal(search('observe').matches.some(row => row.id === 'add-0054'), false)
})

test('restaurant is attested twice and links to the first printed meaning in Lesson 6', () => {
  const row = readDictionaryEvidence().courseWords.find(item => item.id === 'cw-0359')
  assert.equal(row.sources.length, 2)
  assert.match(row.sources[0], /^Churchward, Tongan Dictionary \(1959\), p\. 137, headword fale kai$/)
  assert.match(row.sources[1], /^EALD .*nouns, entry 1162 counting from 1$/)
  const line = readLessons()[6].split('\n')[52]
  assert.ok(line.startsWith('*fale kai*. cafe, restaurant '))
  const pair = drawExamples()['book-v0126'].find(item => item.line === 53)
  assert.deepEqual([pair.tongan, pair.at, '*' + pair.tongan + '*. ' + pair.english], ['fale kai', [0, 4], line])
  assert.equal(index.pageBySlug.get('fale-kai').entries[0].examples.some(example => example.line === 53), false)
})

test('only the exact reviewed component keeps its compound gloss, with all usual exclusions intact', () => {
  const lines = readLessons()[6].split('\n')
  const owner = { id: 'book-v0126', tongan: 'fale', english: 'house, building', lesson: 6 }
  const other = { id: 'cw-0359', tongan: 'fale kai', english: 'restaurant', lesson: 6 }
  const rule = {
    owner: owner.id, other: other.id, meaning: owner.english, otherMeaning: other.english,
    lesson: 6, component: 'fale', lines: { 53: lines[52] },
  }
  const kept = (rules, rows = [owner, other], printed = lines) => {
    const got = selectExamples({ rows, lessons: { 6: printed.join('\n') }, reviewedOverlaps: rules })
    return got[owner.id]?.some(item => item.tongan === other.tongan) || false
  }
  assert.ok(kept([rule]))
  assert.equal(kept([]), false)
  for (const change of [{ lesson: 5 }, { component: undefined }, { component: 'kai' }, { meaning: 'house' },
    { otherMeaning: 'cafe' }, { other: 'third' }, { owner: 'third' }]) {
    assert.equal(kept([{ ...rule, ...change }]), false)
  }
  assert.equal(kept([rule], [owner, { ...other, lesson: 7 }]), false)
  assert.equal(kept([rule], [owner, other, { ...other, id: 'third' }]), false)
  assert.equal(kept([rule], [owner, other, { ...owner, id: 'third' }]), false)
  const revised = lines.slice()
  revised[52] = lines[52].replace('cafe,', 'cafe, ')
  assert.notEqual(revised[52], lines[52])
  assert.equal(kept([rule], [owner, other], revised), false)
  assert.equal(kept([rule], [owner, other], ['', ...lines]), false)
})
