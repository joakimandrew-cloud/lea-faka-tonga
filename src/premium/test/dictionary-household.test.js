import assert from 'node:assert/strict'
import test from 'node:test'
import { loadDictionaryIndex, readDictionarySources } from '../../../scripts/lib/dictionary-data.mjs'
import { buildDictionary, searchDictionaryDetailed } from '../lib/course-dictionary.js'
import { ADDED_WORD_LABEL, buildAdditionSearchEntries, withEnglishKeys } from '../lib/dictionary-additions.js'
import { buildCourseWordSearchEntries } from '../lib/dictionary-course-words.js'
import { englishSlug, plainKey, wordSlug } from '../lib/dictionary-text.js'
import { buildWordListSearchEntries } from '../lib/word-lists.js'

const target = [
  ['add-0076', 'soap', 'koa', 'soap', 'noun'],
  ['add-0077', 'towel', 'taueli', 'towel (also spelled tauveli)', 'noun'],
  ['add-0078', 'towel', 'tauveli', 'towel (also spelled taueli)', 'noun'],
  ['add-0079', 'bucket', 'kane', 'bucket', 'noun'],
  ['add-0080', 'brush', 'polosi', 'brush (tool)', 'noun'],
  ['add-0081', 'comb', 'helu', 'comb (for hair)', 'noun'],
  ['add-0082', 'mirror', 'sioʻata', 'mirror', 'noun'],
  ['add-0083', 'shoe', 'sū', 'shoe', 'noun'],
  ['add-0084', 'skirt', 'piva', 'skirt', 'noun'],
  ['add-0085', 'trousers', 'talausese', 'trousers', 'noun'],
  ['add-0086', 'umbrella', 'fakamalu', 'umbrella', 'noun'],
  ['add-0087', 'key', 'kī', 'key (for a lock)', 'noun'],
  ['add-0088', 'electricity', 'ʻuhila', 'electricity', 'noun'],
  ['add-0089', 'lamp', 'maama', 'lamp', 'noun'],
  ['add-0090', 'pillow', 'pilo', 'pillow', 'noun'],
  ['add-0091', 'soft', 'molū', 'soft (to the touch)', 'adjective'],
  ['add-0092', 'noisy', 'longoaʻa', 'noisy', 'adjective'],
  ['add-0093', 'floor', 'faliki', 'floor (of a room)', 'noun'],
  ['add-0094', 'sweep', 'tafi', 'to sweep (using a broom)', 'verb'],
  ['add-0095', 'rubbish', 'veve', 'rubbish, garbage', 'noun'],
  ['add-0096', 'empty', 'maha', 'empty (no liquid left)', 'adjective'],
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

test('household lookups reach the same meaning from English, marked Tongan and everyday typing', () => {
  for (const [id, query, form, gloss, part] of target) {
    const page = index.pageBySlug.get(wordSlug(form))
    const word = page.entries.find(item => item.id === id)
    assert.deepEqual([word.display, word.english, word.partOfSpeech], [form, gloss, part], id)
    assert.deepEqual([word.kind, word.lesson, word.examples], ['added', null, []], id)
    const head = index.englishBySlug.get(englishSlug(query))
    assert.ok(head.entries.includes(word), id)
    assert.ok(word.englishPages.some(link => link.path === head.path), id)
    for (const text of new Set([query, form, plainKey(form), form.replaceAll('ʻ', "'")])) {
      const result = search(text)
      assert.equal(result.fallback, null, text)
      const hit = result.matches.find(item => item.id === id)
      assert.ok(hit, text)
      assert.deepEqual([hit.wordHref, hit.english, hit.label, hit.href], [page.path, gloss, ADDED_WORD_LABEL, null], text)
      if (text === form || (text === query && query !== 'towel')) assert.equal(result.matches[0], hit, text)
    }
  }
  assert.equal(search('garbage').matches[0].id, 'add-0095')
  assert.equal(index.englishBySlug.get('garbage').entries[0].id, 'add-0095')
  assert.ok(ids(search('soft').partial).includes('book-v0212'))
})

test('one English towel page links to both independently supported spellings', () => {
  const page = index.englishBySlug.get('towel')
  assert.deepEqual(page.entries.map(entry => [entry.display, entry.path]), [
    ['taueli', '/dictionary/taueli'], ['tauveli', '/dictionary/tauveli'],
  ])
  assert.deepEqual(ids(search('towel').matches), ['add-0077', 'add-0078'])
  for (const word of page.entries) {
    assert.equal(search(word.display).matches[0].id, word.id)
    assert.equal(index.pageBySlug.get(word.slug).entries[0], word)
    assert.deepEqual(word.englishPages.map(link => link.path), [page.path])
  }
})

test('koa and kī share addresses with lesson words while keeping pronunciation and examples distinct', () => {
  for (const [query, first, second] of [
    ['koa', 'add-0076', 'book-v0475'], ['koā', 'book-v0475', 'add-0076'],
    ['ki', 'book-v0138', 'add-0087'], ['kī', 'add-0087', 'book-v0138'],
  ]) {
    for (const spelling of [query, query.toUpperCase(), query.normalize('NFD')]) {
      assert.deepEqual(ids(search(spelling).matches).slice(0, 2), [first, second], spelling)
    }
  }
  for (const [slug, lessonId, form, lesson, lines, addition] of [
    ['koa', 'book-v0475', 'koā', 38, [197], 'add-0076'],
    ['ki', 'book-v0138', 'ki', 7, [33, 35, 167], 'add-0087'],
  ]) {
    const rows = index.pageBySlug.get(slug).entries
    assert.deepEqual(ids(rows), [lessonId, addition])
    assert.deepEqual([rows[0].display, rows[0].lesson.href], [form, '/lessons/' + lesson])
    assert.deepEqual(rows[0].examples.map(item => item.line), lines)
    assert.deepEqual([rows[1].lesson, rows[1].examples], [null, []])
  }
  assert.equal(search('please tell me').matches[0].id, 'book-v0475')
  assert.equal(search('toward').matches[0].id, 'book-v0138')
})
