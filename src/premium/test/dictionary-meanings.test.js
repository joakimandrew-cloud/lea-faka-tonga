import assert from 'node:assert/strict'
import test from 'node:test'
import { drawExamples, loadDictionaryIndex, readDictionaryEvidence, readDictionarySources, readLessons } from '../../../scripts/lib/dictionary-data.mjs'
import { buildDictionary, searchDictionaryDetailed } from '../lib/course-dictionary.js'
import { buildAdditionSearchEntries, withEnglishKeys } from '../lib/dictionary-additions.js'
import { buildCourseWordSearchEntries } from '../lib/dictionary-course-words.js'
import { selectExamples } from '../lib/dictionary-examples.js'
import { englishSlug, plainKey, wordSlug } from '../lib/dictionary-text.js'
import { buildWordListSearchEntries } from '../lib/word-lists.js'

const cases = [
  ['cw-0368', 'puke', 'to grab, hold, seize', 'verb', 33, 'book-v0168', ['grab', 'hold', 'seize']],
  ['cw-0369', 'talavou', 'handsome, good-looking', 'adjective', 27, 'book-v0250', ['handsome', 'good-looking']],
  ['cw-0370', 'tō', 'to fall', 'verb', 27, 'book-v0243', ['fall']],
  ['cw-0371', 'tā', 'to hit, strike, chop', 'verb', 33, 'book-v0435', ['hit', 'strike', 'chop']],
  ['cw-0372', 'siʻi', 'small', 'adjective', 16, 'book-v0388', ['small']],
  ['cw-0373', 'foki', 'also, too (as well)', 'particle', 30, 'book-v0054', ['also', 'too']],
  ['cw-0374', 'loto', 'to want, be willing', 'verb', 36, 'book-v0497', ['want', 'be willing']],
  ['cw-0375', 'muʻa', 'front, ahead of (as in ki muʻa)', 'spatial noun', 22, 'book-v0111', ['front', 'ahead of']],
  ['cw-0376', 'mei', 'almost, nearly (lighter form of meimei)', 'adverb', 27, 'book-v0141', ['almost', 'nearly']],
]
const { vocabulary, wordLists, courseWords, additions, englishKeys } = readDictionarySources()
const evidence = readDictionaryEvidence()
const index = loadDictionaryIndex()
const searchRows = withEnglishKeys([
  ...buildDictionary(vocabulary), ...buildCourseWordSearchEntries(courseWords),
  ...buildWordListSearchEntries(wordLists), ...buildAdditionSearchEntries(additions),
], englishKeys)
const results = query => searchDictionaryDetailed(searchRows, query).matches
const ids = query => results(query).map(row => row.id)
const word = id => index.entries.find(row => row.id === id)
const page = q => index.englishBySlug.get(englishSlug(q))
const lessons = readLessons()
const examples = drawExamples()

test('all nine additional meanings have precise course links, independent evidence and the earlier word page', () => {
  assert.equal(cases.length, 9)
  assert.equal(new Set(cases.map(row => row[0])).size, 9)
  for (const [id, form, meaning, role, lesson, earlier] of cases) {
    const item = word(id)
    assert.deepEqual([item.kind, item.display, item.english, item.partOfSpeech], ['course-word', form, meaning, role], id)
    assert.equal(item.lesson.href, '/lessons/' + lesson)
    assert.equal(item.foundIn ?? null, null)
    assert.equal(item.path, word(earlier).path)
    assert.equal(item.slug, wordSlug(form))
    assert.ok(index.pageBySlug.get(item.slug).entries.includes(item))
    assert.equal(vocabulary.some(row => row.id === id), false)
    const refs = evidence.courseWords.filter(r => r.id === id)
    assert.equal(refs.length, 1)
    assert.ok(refs[0].sources[0].startsWith('Churchward, Tongan Dictionary (1959), p. '))
    assert.ok(refs[0].sources[0].includes('headword ' + form))
  }
})

test('all 18 English searches are direct and point back to the right meaning', () => {
  assert.equal(new Set(cases.flatMap(row => row[6])).size, 18)
  for (const [id, , , , , , terms] of cases) {
    for (const term of terms) {
      assert.ok(page(term).entries.includes(word(id)), term)
      assert.ok(word(id).englishPages.some(p => p.path === page(term).path))
      for (const q of [term, term.toUpperCase(), '  ' + term + '  ']) {
        const match = results(q).find(r => r.id === id)
        assert.ok(match, q)
        assert.deepEqual([match.english, match.href, match.wordHref],
          [word(id).english, word(id).lesson.href, word(id).path], q)
      }
    }
  }
  assert.equal(ids('good looking')[0], 'cw-0369')
  assert.equal(ids('willing')[0], 'cw-0374')
  assert.equal(ids('to fall')[0], 'cw-0370')
  assert.equal(ids('also')[0], 'cw-0373')
  // Unmarked Tongan for toʻo takes precedence over the English reading of "too".
  assert.deepEqual(ids('too').slice(0, 3), ['book-v0370', 'book-v0443', 'cw-0373'])
  const wants = ids('want')
  for (const id of ['book-v0159', 'cw-0374', 'book-v0113']) assert.ok(wants.includes(id), id)
  assert.equal(ids('meimei')[0], 'book-v0351')
})

test('marked and plain inputs keep both meanings, including the glottal stops and the long vowels', () => {
  for (const [id, form, , , , earlier] of cases) {
    for (const q of new Set([form, form.toUpperCase(), form.normalize('NFD'), plainKey(form), form.replaceAll('ʻ', "'"), form.replaceAll('ʻ', '’')])) {
      const exact = ids(q)
      assert.ok(exact.indexOf(earlier) >= 0 && exact.indexOf(id) > exact.indexOf(earlier), q)
    }
  }
  assert.deepEqual(ids('tā'), ['book-v0435', 'cw-0371'])
  assert.deepEqual(ids('hit'), ['cw-0371', 'cw-0091'])
  assert.ok(!ids('hit').includes('book-v0453')) // "white" contains these letters.
  assert.equal(ids("tā'i")[0], 'cw-0091')
  assert.deepEqual(ids('ki mua'), ['book-v0517'])
})

test('the six existing English pages retain their previous rows alongside the added senses', () => {
  for (const [q, expected] of [
    ['small', ['book-v0205', 'book-v0225', 'book-v0328', 'cw-0372']],
    ['hit', ['cw-0091', 'cw-0371']], ['front', ['book-v0498', 'cw-0375']],
    ['want', ['book-v0159', 'cw-0374']], ['almost', ['book-v0351', 'cw-0376']],
    ['nearly', ['book-v0351', 'cw-0376']],
  ]) assert.deepEqual(page(q).entries.map(r => r.id), expected, q)
  for (const q of ['almost', 'nearly']) assert.deepEqual(ids(q), ['book-v0351', 'cw-0376'])
  for (const [q, id] of [['sick', 'book-v0168'], ['young man', 'book-v0250'], ['plant', 'book-v0243'],
    ['few', 'book-v0388'], ['return', 'book-v0054'], ['inside', 'book-v0497'], ['please', 'book-v0111'],
    ['from', 'book-v0141'], ['breadfruit', 'cw-0367']]) assert.ok(ids(q).includes(id), q)
  assert.ok(!ids('cut').includes('cw-0371'))
  assert.ok(!ids('autumn').includes('cw-0370'))
  assert.ok(!ids('sick').includes('cw-0368'))
})

test('the 13 current lesson pairs stay in their original order on the six older meanings', () => {
  const owners = [
    ['book-v0141', 7, [35, 213]], ['book-v0243', 17, [138, 139]],
    ['book-v0435', 34, [160, 162]], ['book-v0054', 1, [118]],
    ['book-v0497', 40, [46, 13, 21]], ['book-v0111', 5, [119, 127, 129]],
  ]
  assert.equal(owners.flatMap(row => row[2]).length, 13)
  for (const [id, n, lines] of owners) {
    assert.equal(word(id).lesson.number, n)
    assert.deepEqual(examples[id].map(p => p.line), lines, id)
    assert.deepEqual(word(id).examples.map(p => p.line), lines, id)
    for (const p of examples[id]) assert.ok(lessons[n].split('\n')[p.line - 1].includes(p.tongan))
  }
  assert.deepEqual(examples['book-v0497'].map(p => p.kind), ['sentence', 'phrase', 'phrase'])
})

test('the two annotated lines stay in the book and are excluded as plain translation pairs', () => {
  assert.equal(lessons[7].split('\n')[32], "*Na'á ku ha'u mei Fisi* *(Fiji)* *ki Tonga.* I came from Fiji to Tonga.")
  assert.equal(lessons[27].split('\n')[159], "*Na'á ku meimei tō 'anepō.* I almost fell last night. (this *tō* means \"fall\", a different sense from Lesson 17's *tō* \"plant\")")
  assert.ok(!examples['book-v0141'].some(pair => pair.line === 33))
  assert.equal(examples['cw-0370'], undefined)
})

test('the three extractable examples are full lesson sentences for foki and mei', () => {
  const expected = new Map([
    ['cw-0373', [[132, 'Whatever town we are in, God is also there.']]],
    ['cw-0376', [[164, 'He has nearly come back.'], [166, 'The work is almost finished.']]],
  ])
  for (const [id, form, , , n] of cases) {
    const pairs = examples[id] || []
    assert.deepEqual(pairs.map(p => [p.line, p.english]), expected.get(id) || [], id)
    for (const p of pairs) {
      assert.equal(p.kind, 'sentence')
      assert.equal(p.tongan.slice(...p.at), form)
      assert.equal(lessons[n].split('\n')[p.line - 1], '*' + p.tongan + '* ' + p.english)
    }
  }
  assert.deepEqual(index.pageBySlug.get('mei').entries.map(r => [r.english, r.examples.length]), [
    ['from', 2], ['almost, nearly (lighter form of meimei)', 2], ['breadfruit', 0],
  ])
})

test('a reviewed sentence for mei requires the exact text, meaning, lesson and both distinct competing senses', () => {
  const rows = ['book-v0141', 'cw-0367', 'cw-0376'].map(id => {
    const item = word(id)
    return { id, tongan: item.tongan, english: item.english, lesson: item.lesson.number }
  })
  for (const [i, line] of [[0, 35], [2, 166]]) {
    const { id: owner, english: meaning, lesson } = rows[i]
    const others = rows.filter(r => r.id !== owner).map(r => ({ id: r.id, meaning: r.english }))
    const printed = lessons[lesson].split('\n')[line - 1]
    const rule = { owner, meaning, lesson, others, lines: { [line]: printed } }
    const keep = (changes, input = rows) => selectExamples({
      rows: input, lessons: { [lesson]: lessons[lesson] }, reviewedOverlaps: [{ ...rule, ...changes }],
    })[owner]?.map(p => p.line) || []
    assert.deepEqual(keep({}), [line])
    assert.deepEqual(keep({ others: [...others].reverse() }), [line])
    for (const change of [
      { owner: '' }, { meaning: '' }, { lesson: 0 }, { lines: { [line]: printed + 'x' } },
      { others: others.slice(1) }, { others: [others[0], others[0]] },
      { others: [others[0], { ...others[1], meaning: '' }] },
    ]) assert.deepEqual(keep(change), [])
    assert.deepEqual(keep({}, [...rows, { ...rows[1], id: 'another' }]), [])
  }
})
