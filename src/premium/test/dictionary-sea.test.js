// Sea and boats. Exercise both directions, the ordinary unmarked keyboard and
// existing lesson examples through the same search feeds as the dictionary.
import assert from 'node:assert/strict'
import test from 'node:test'
import { drawExamples, loadDictionaryIndex, readDictionaryEvidence, readDictionarySources } from '../../../scripts/lib/dictionary-data.mjs'
import { buildDictionary, searchDictionaryDetailed } from '../lib/course-dictionary.js'
import { ADDED_WORD_LABEL, buildAdditionSearchEntries, withEnglishKeys } from '../lib/dictionary-additions.js'
import { buildCourseWordSearchEntries } from '../lib/dictionary-course-words.js'
import { englishSlug, plainKey, wordSlug } from '../lib/dictionary-text.js'
import { buildWordListSearchEntries } from '../lib/word-lists.js'

const cases = [
  ['add-0114', 'blowhole', 'pupuʻa', 'blowhole (in a reef)', 'noun'],
  ['add-0115', 'canoe', 'pōpao', 'canoe', 'noun'],
  ['add-0116', 'choppy', 'hou', 'choppy (of the sea)', 'verb'],
  ['add-0117', 'compass', 'kāpasa', 'compass (for navigation)', 'noun'],
  ['add-0118', 'conch', 'keleʻa', 'conch (the shell)', 'noun'],
  ['add-0119', 'current', 'ʻau', 'current (in the sea)', 'noun'],
  ['add-0120', 'deep', 'loloto', 'deep (of water)', 'adjective'],
  ['add-0121', 'dive', 'uku', 'to dive (under water)', 'verb'],
  ['add-0122', 'drift', 'tēkina', 'to drift (on the water)', 'verb'],
  ['add-0123', 'fishing', 'toutai', 'to go fishing', 'verb'],
  ['add-0124', 'high tide', 'tau', 'high tide (the tide is fully in)', 'verb'],
  ['add-0125', 'mast', 'fanā', 'mast (on a boat)', 'noun'],
  ['add-0126', 'net', 'kupenga', 'net (for catching fish)', 'noun'],
  ['add-0127', 'paddle', 'fohe', 'paddle, oar', 'noun'],
  ['add-0128', 'row', 'ʻaʻalo', 'to row (a boat)', 'verb'],
  ['add-0129', 'shallow', 'mamaha', 'shallow (of water)', 'adjective'],
  ['add-0130', 'shellfish', 'fingota', 'shellfish (and other sea life)', 'noun'],
  ['add-0131', 'sink', 'ngoto', 'to sink (in water)', 'verb'],
  ['add-0132', 'low tide', 'mamaha', 'low tide (the tide is out)', 'verb'],
  ['add-0133', 'anchor', 'lī taula', 'to anchor (a boat)', 'verb phrase'],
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

test('all 20 sea meanings answer directly and credit two works without claiming a lesson', () => {
  assert.equal(cases.length, 20)
  assert.equal(new Set(cases.map(([, q]) => q)).size, 20)
  for (const [id, query, form, gloss, pos] of cases) {
    const row = word(id)
    assert.deepEqual([row.display, row.english, row.partOfSpeech], [form, gloss, pos], query)
    assert.deepEqual([row.kind, row.added.note, row.lesson, row.examples], ['added', ADDED_WORD_LABEL, null, []])
    assert.equal(ids(query)[0], id, query)
    assert.equal(english(query).entries[0], row)
    assert.ok(row.englishPages.some(link => link.path === english(query).path))
    const page = index.pageBySlug.get(wordSlug(form))
    assert.ok(page.entries.includes(row))
    const refs = evidence.additions.filter(record => record.id === id)
    assert.equal(refs.length, 1)
    const works = refs[0].sources.map(s => s.split(',')[0])
    assert.equal(new Set(works).size, id === 'add-0119' ? 3 : 2)
    assert.equal(works.length, new Set(works).size)
    for (const typed of new Set([query, form, plainKey(form), form.toUpperCase(), form.normalize('NFD'), form.replaceAll('ʻ', "'")])) {
      const result = search(typed)
      assert.equal(result.fallback, null, typed)
      const hit = result.matches.find(r => r.id === id)
      assert.ok(hit, typed)
      assert.deepEqual([hit.wordHref, hit.english, hit.href, hit.label], [page.path, gloss, null, ADDED_WORD_LABEL])
    }
  }
})

test('a water current, arriving and the time word stay distinct, including the original complete example', () => {
  assert.equal(ids('current')[0], 'add-0119')
  assert.ok(search('current').partial.some(r => r.id === 'cw-0044'))
  assert.equal(ids('currently')[0], 'cw-0044')
  for (const q of ['ʻau', "'au", '‘au']) assert.equal(ids(q)[0], 'add-0119', q)
  for (const q of ['aʻu', "a'u", 'au']) assert.equal(ids(q)[0], 'book-v0480', q)
  assert.deepEqual(index.pageBySlug.get('au').words.slice().sort(), ['aʻu', 'ʻau'].sort())
  const prior = word('book-v0480')
  assert.equal(prior.lesson.number, 38)
  assert.deepEqual(prior.examples.map(pair => pair.line), [58])
  const examples = drawExamples()
  assert.equal(examples['book-v0480'][0].tongan, "'Ofa pē kuo nau a'u ki ai.")
  assert.equal(examples['add-0119'], undefined)
})

test('full tide, low tide, shallow and the earlier year coexist on the right pages', () => {
  assert.equal(ids('tau')[0], 'add-0124')
  for (const q of ['taʻu', "ta'u", 'year']) assert.equal(ids(q)[0], 'book-v0041', q)
  assert.equal(ids('tau mai')[0], 'book-v0194')
  assert.deepEqual(ids('tide').sort(), ['add-0124', 'add-0132'])
  assert.deepEqual(ids('mamaha'), ['add-0129', 'add-0132'])
  assert.deepEqual(index.pageBySlug.get('mamaha').entries.map(row => row.id), ids('mamaha'))
  assert.equal(word('add-0132').path, word('add-0129').path)
  assert.deepEqual(ids('shallow'), ['add-0129'])
  assert.deepEqual(ids('low tide'), ['add-0132'])
  assert.deepEqual(ids('high tide'), ['add-0124'])
})

test('the boat action, its equipment and the longer English questions land on the intended senses', () => {
  for (const [query, id] of [
    ['go fishing', 'add-0123'], ['fishing net', 'add-0126'], ['oar', 'add-0127'],
    ['conch shell', 'add-0118'], ['ocean current', 'add-0119'], ['drop anchor', 'add-0133'],
  ]) {
    assert.equal(ids(query)[0], id, query)
    assert.equal(english(query).entries[0], word(id), query)
  }
  assert.deepEqual(ids('row'), ['add-0128'])
  assert.equal(word('add-0126').lesson, null)
  assert.equal(word('add-0126').examples.length, 0)
  assert.deepEqual(ids('lī taula'), ['add-0133'])
  assert.equal(word('add-0133').path, '/dictionary/li-taula')
  assert.equal(ids('li')[0], 'book-v0364')
  assert.ok(!index.pageBySlug.has('taula'), 'the standalone noun has no independent second source')
})
