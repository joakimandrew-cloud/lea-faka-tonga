import assert from 'node:assert/strict'
import test from 'node:test'
import { drawExamples, loadDictionaryIndex, readDictionarySources, readLessons } from '../../../scripts/lib/dictionary-data.mjs'
import { buildDictionary, searchDictionaryDetailed } from '../lib/course-dictionary.js'
import { ADDED_WORD_LABEL, buildAdditionSearchEntries, withEnglishKeys } from '../lib/dictionary-additions.js'
import { buildCourseWordSearchEntries } from '../lib/dictionary-course-words.js'
import { selectExamples } from '../lib/dictionary-examples.js'
import { otherSiblingWords } from '../lib/dictionary-pages.js'
import { dictionaryPageMeta } from '../../seo/meta.js'
import { englishSlug, plainKey, wordSlug } from '../lib/dictionary-text.js'
import { buildWordListSearchEntries } from '../lib/word-lists.js'

// The first everyday group. A search term may be narrower than the displayed
// meaning. Keep the usage limits visible in both search and the word pages.
const lookups = [
  ['add-0011', 'shark', 'ʻanga', 'shark'],
  ['add-0012', 'turtle', 'fonu', 'turtle'],
  ['add-0013', 'whale', 'tofuaʻa', 'whale'],
  ['add-0014', 'reef', 'hakau', 'reef (coral visible at low tide)'],
  ['add-0015', 'wave', 'peau', 'wave (at sea)'],
  ['add-0016', 'rugby', 'ʻakapulu', 'football'],
  ['add-0017', 'scrum', 'sikalamu', 'scrum (in rugby)'],
  ['add-0018', 'kick', 'ʻaka', 'to kick'],
  ['add-0019', 'catch', 'hapo', 'catch (a ball)'],
  ['add-0020', 'score a try', 'tataʻo', 'score a try (in rugby)'],
  ['add-0021', 'sister', 'tuofefine', 'sister (of a man or boy)'],
  ['add-0022', 'brother', 'tuongaʻane', 'brother (of a woman or girl)'],
  ['add-0023', 'older sibling', 'taʻokete', 'older sibling (of the same sex)'],
  ['add-0024', 'younger sibling', 'tehina', 'younger sibling (of the same sex)'],
  ['add-0025', 'daughter', 'ʻofefine', 'daughter (in relation to her father)'],
  ['add-0026', 'sell', 'fakatau', 'to sell'],
  ['add-0027', 'cheap', 'maʻamaʻa', 'cheap (low in price)'],
  ['add-0028', 'expensive', 'mamafa', 'expensive (high in price)'],
  ['add-0029', 'price', 'mahuʻinga', 'price (of an item)'],
  ['cw-0358', 'bread', 'mā', 'bread'],
  ['add-0030', 'nurse', 'neesi', 'nurse (health worker)'],
  ['add-0031', 'medicine', 'faitoʻo', 'medicine (a remedy)'],
  ['add-0032', 'fever', 'mofi', 'fever'],
  ['add-0033', 'kitchen', 'peito', 'kitchen'],
  ['add-0034', 'milk', 'huʻakau', 'milk (from a cow)'],
  ['add-0035', 'quiet', 'fakalongolongo', 'to be quiet'],
  ['add-0036', 'trust', 'falala', 'to trust (rely on someone)'],
  ['add-0037', 'frightening', 'fakailifia', 'frightening'],
  ['add-0038', 'nervous', 'manavasiʻi', 'nervous (feeling anxious)'],
  ['add-0039', 'jealous', 'meheka', 'jealous'],
]

const data = readDictionarySources()
const index = loadDictionaryIndex()
const entries = withEnglishKeys([
  ...buildDictionary(data.vocabulary),
  ...buildCourseWordSearchEntries(data.courseWords),
  ...buildWordListSearchEntries(data.wordLists),
  ...buildAdditionSearchEntries(data.additions),
], data.englishKeys)
const find = query => searchDictionaryDetailed(entries, query)
const ids = rows => rows.map(row => row.id)

test('everyday searches lead to the right meaning in either language with or without marks', () => {
  for (const [id, query, tongan, meaning] of lookups) {
    const { matches, fallback } = find(query)
    const first = matches[0]
    assert.equal(fallback, null, query)
    assert.deepEqual([first.id, first.tongan, first.english], [id, tongan, meaning], query)
    const page = index.pageBySlug.get(wordSlug(tongan))
    const word = page.entries.find(item => item.id === id)
    assert.equal(first.wordHref, page.path)
    assert.deepEqual([word.display, word.english], [tongan, meaning])
    for (const spelling of new Set([tongan, plainKey(tongan)])) {
      const found = find(spelling)
      assert.equal(found.fallback, null, spelling)
      assert.ok(ids(found.matches).includes(id), spelling)
    }
    const english = index.englishBySlug.get(query === 'quiet' ? 'be-quiet' : englishSlug(query))
    assert.equal(english.entries[0], word, query)
    assert.ok(word.englishPages.some(link => link.path === english.path), query)
    if (id === 'cw-0358') {
      assert.equal(word.kind, 'course-word')
      assert.deepEqual([first.lesson, first.href, word.lesson.href], [3, '/lessons/3', '/lessons/3'])
    } else {
      assert.equal(word.kind, 'added')
      assert.deepEqual([first.label, word.added.note], [ADDED_WORD_LABEL, ADDED_WORD_LABEL])
      assert.deepEqual([first.lesson, first.href, word.lesson, word.examples], [null, null, null, []])
    }
  }
})

test('six existing pages keep their earlier rows and separate the new senses', () => {
  const shared = {
    anga: ['book-v0556', 'add-0011'],
    fakatau: ['book-v0296', 'add-0026'],
    maamaa: ['book-v0410', 'wl-body-046', 'add-0027'],
    mamafa: ['book-v0412', 'add-0028'],
    mahuinga: ['cw-0286', 'add-0029'],
    ma: ['book-v0265', 'book-v0585', 'cw-0358'],
  }
  for (const [slug, rows] of Object.entries(shared)) assert.deepEqual(index.pageBySlug.get(slug).rowIds, rows)
  for (const [query, id] of Object.entries({
    'ʻanga': 'add-0011', '-ʻanga': 'book-v0556', buy: 'book-v0296', lungs: 'wl-body-046',
    heavy: 'book-v0412', important: 'cw-0286', football: 'add-0016', try: 'book-v0313',
  })) assert.equal(find(query).matches[0].id, id, query)
  assert.doesNotMatch(dictionaryPageMeta(index.pageBySlug.get('anga')).description, /typed/)
  for (const slug of ['fakatau', 'maamaa', 'mamafa', 'mahuinga']) {
    assert.ok(dictionaryPageMeta(index.pageBySlug.get(slug)).description.includes('typed “' + slug + '”'))
  }
  const football = index.pageBySlug.get('akapulu').entries[0]
  assert.equal(football.english, 'football')
  assert.deepEqual(football.englishPages.map(link => link.headword), ['football', 'rugby'])
  assert.deepEqual(ids(find('rugby').matches), [football.id])
})

test('the sibling comparison complements the direct matches and keeps restrictions visible', () => {
  const siblings = lookups.slice(10, 14)
  for (const [, query] of siblings) {
    const matches = find(query).matches
    const comparison = otherSiblingWords(index, matches)
    assert.equal(matches.length, 1)
    assert.deepEqual(comparison.map(row => [row.id, row.english]),
      siblings.filter(([, q]) => q !== query).map(([id, , , meaning]) => [id, meaning]))
  }
  for (const query of ['sibling', 'siblings']) {
    const results = find(query).matches
    assert.deepEqual(ids(results), ['book-v0244', 'add-0023', 'add-0024'])
    assert.equal(results[0].href, '/lessons/17')
    assert.deepEqual(ids(otherSiblingWords(index, results)), ['add-0021', 'add-0022'])
  }
  for (const page of [index.pageBySlug.get('tokoua'), index.englishBySlug.get('sibling')]) {
    assert.deepEqual(ids(otherSiblingWords(index, page.entries)), siblings.map(([id]) => id))
  }
  const pair = find('younger brother').matches
  assert.deepEqual(ids(pair).sort(), ['add-0022', 'add-0024'])
  assert.deepEqual(ids(otherSiblingWords(index, pair)), ['add-0021', 'add-0023'])
  assert.deepEqual(otherSiblingWords(index, find('daughter').matches), [])
  assert.deepEqual(otherSiblingWords(index, entries), [])
  assert.deepEqual(otherSiblingWords(index, []), [])
})

test('the four reviewed examples remain with the number connector and buy', () => {
  const examples = drawExamples()
  assert.deepEqual(examples['book-v0265'].map(pair => pair.line), [41, 43, 60])
  assert.deepEqual(examples['book-v0296'].map(pair => pair.line), [82])
  assert.equal(examples['cw-0358'], undefined)
  assert.equal(examples['add-0026'], undefined)
})

test('review only covers the exact printed pair, lesson, owner and one competing meaning', () => {
  const lines = readLessons()[21].split('\n')
  const owner = { id: 'book-v0296', tongan: 'fakatau', english: 'buy', lesson: 21 }
  const other = { id: 'add-0026', tongan: 'fakatau', english: 'to sell', lesson: null }
  const rule = {
    owner: owner.id, other: other.id, meaning: owner.english, otherMeaning: other.english,
    lesson: 21, lines: { 82: lines[81] },
  }
  const run = (rules, rows = [owner, other], text = lines.join('\n')) => selectExamples({
    rows, lessons: { 21: text }, reviewedOverlaps: rules,
  })
  assert.deepEqual(run([rule])[owner.id].map(pair => pair.line), [82])
  assert.deepEqual(run(), {})
  assert.deepEqual(run([rule], [owner, other, { ...other, id: 'third' }]), {})
  for (const change of [{ lesson: 20 }, { owner: 'other' }, { other: 'third' }, { meaning: 'to buy' }, { otherMeaning: 'sell' }]) {
    assert.deepEqual(run([{ ...rule, ...change }]), {})
  }
  const revised = lines.slice()
  revised[81] = revised[81].replace('Can Pita', 'Can  Pita')
  assert.notEqual(revised[81], lines[81])
  assert.ok(run([], [owner], revised.join('\n'))[owner.id])
  assert.deepEqual(run([rule], [owner, other], revised.join('\n')), {})
  assert.deepEqual(run([rule], [owner, other], '\n' + lines.join('\n')), {})
})
