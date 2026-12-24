// Market, garden and everyday food. Exercise both directions, the ordinary unmarked keyboard and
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
  ['cw-0367', 'breadfruit', 'mei', 'breadfruit', 'noun'],
  ['add-0170', 'fruit', 'foʻi ʻakau', 'fruit (one piece)', 'noun'],
  ['add-0171', 'grape', 'kālepi', 'grape', 'noun'],
  ['add-0172', 'papaya', 'lesi', 'papaya', 'noun'],
  ['add-0173', 'watermelon', 'meleni', 'watermelon', 'noun'],
  ['add-0174', 'cabbage', 'kāpisi', 'cabbage', 'noun'],
  ['add-0175', 'carrot', 'kāloti', 'carrot', 'noun'],
  ['add-0176', 'cucumber', 'kiukamipa', 'cucumber', 'noun'],
  ['add-0177', 'potato', 'pateta', 'potato', 'noun'],
  ['add-0178', 'seed', 'tenga', 'seed', 'noun'],
  ['add-0179', 'dig', 'keli', 'to dig (soil)', 'verb'],
  ['add-0180', 'draw water', 'ʻutu', 'to draw water', 'verb'],
  ['add-0181', 'harvest', 'utu', 'to harvest (yams only)', 'verb'],
  ['add-0182', 'flour', 'māhoaʻa', 'flour', 'noun'],
  ['add-0183', 'butter', 'pata', 'butter', 'noun'],
  ['add-0184', 'cake', 'keke', 'cake', 'noun'],
  ['add-0185', 'coffee', 'kofi', 'coffee', 'noun'],
  ['add-0186', 'sandwich', 'sanuisi', 'sandwich', 'noun'],
  ['add-0187', 'sausage', 'sōsisi', 'sausage', 'noun'],
  ['add-0188', 'soup', 'supo', 'soup', 'noun'],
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
const usedIn = new Map([['cw-0367', 35]])

test('all 20 market, garden and everyday food meanings have direct results, precise links and distinct supporting works', () => {
  assert.equal(cases.length, 20)
  assert.equal(new Set(cases.map(([, q]) => q)).size, 20)
  for (const [id, query, form, gloss, pos] of cases) {
    const row = word(id)
    const number = usedIn.get(id)
    assert.deepEqual([row.display, row.english, row.partOfSpeech, row.examples], [form, gloss, pos, []], query)
    if (number) {
      assert.deepEqual([row.kind, row.lesson.number, row.foundIn], ['course-word', number, null])
    } else {
      assert.deepEqual([row.kind, row.added.note, row.lesson], ['added', ADDED_WORD_LABEL, null])
    }
    const references = (number ? evidence.courseWords : evidence.additions).filter(item => item.id === id)
    assert.equal(references.length, 1)
    const works = references[0].sources.map(s => s.split(',')[0])
    assert.equal(new Set(works).size, 2, query)
    assert.equal(works.length, 2)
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

test('breadfruit is the Lesson 35 noun and the Lesson 7 examples still illustrate from', () => {
  const [from, almost, fruit] = index.pageBySlug.get('mei').entries
  assert.deepEqual([almost.id, almost.english, almost.lesson.number], ['cw-0376', 'almost, nearly (lighter form of meimei)', 27])
  assert.deepEqual([from.id, from.english, from.lesson.number], ['book-v0141', 'from', 7])
  assert.deepEqual([fruit.id, fruit.english, fruit.lesson.href], ['cw-0367', 'breadfruit', '/lessons/35'])
  assert.deepEqual(ids('mei'), [from.id, fruit.id, almost.id, 'book-v0186'])
  assert.deepEqual(ids('almost'), ['book-v0351', almost.id])
  assert.equal(word('book-v0351').display, 'meimei')
  assert.match(lessons[27].split('\n')[373], /mei.*almost/)
  assert.match(lessons[35].split('\n')[105], /mei.*breadfruit tree.*mei.*a breadfruit/)
  assert.match(lessons[35].split('\n')[263], /mei.*noun.*breadfruit/)
  const pairs = drawExamples()
  assert.deepEqual(pairs[from.id].map(pair => pair.line), [35, 213])
  for (const pair of pairs[from.id]) {
    assert.equal('*' + pair.tongan + '* ' + pair.english, lessons[7].split('\n')[pair.line - 1])
    assert.equal(pair.tongan.slice(...pair.at), 'mei')
    assert.match(pair.english, /\bfrom\b/)
  }
  for (const [id] of cases) assert.equal(pairs[id], undefined)
})

test('the two-meaning mei fixture rejects a third meaning or a changed lesson or line', () => {
  const a = { ...word('book-v0141'), lesson: 7 }
  const b = { ...word('cw-0367'), lesson: 35 }
  const lines = lessons[7].split('\n')
  const rule = { owner: a.id, meaning: 'from', other: b.id, otherMeaning: 'breadfruit', lesson: 7, lines: { 35: lines[34] } }
  const keep = (changes = {}, rows = [a, b], text = lines) => selectExamples({
    rows, lessons: { 7: text.join('\n') }, reviewedOverlaps: [{ ...rule, ...changes }],
  })[a.id]?.map(pair => pair.line) ?? []
  assert.deepEqual(keep(), [35])
  for (const change of [{ owner: '' }, { other: '' }, { meaning: '' }, { otherMeaning: '' }, { lesson: 0 }, { lines: {} }]) {
    assert.deepEqual(keep(change), [])
  }
  assert.deepEqual(keep({}, [a, b, { ...b, id: 'extra' }]), [])
  const edited = [...lines]
  edited[34] = edited[34].replace('* ', '*  ')
  assert.notEqual(edited[34], lines[34])
  assert.deepEqual(keep({}, [a, b], edited), [])
})

test('harvesting yams and drawing water share an address, with the exact spelling first in search', () => {
  const page = index.pageBySlug.get('utu')
  assert.deepEqual(page.words, ['ʻutu', 'utu'])
  assert.deepEqual(page.entries.map(row => row.english), ['to draw water', 'to harvest (yams only)'])
  for (const typed of ['utu', 'UTU']) assert.deepEqual(ids(typed), ['add-0181', 'add-0180'])
  for (const typed of ['ʻutu', "'utu", 'ʻUTU']) assert.deepEqual(ids(typed), ['add-0180', 'add-0181'])
  assert.deepEqual(ids('draw water'), ['add-0180'])
  assert.deepEqual(ids('water'), ['book-v0085', 'add-0180'])
  assert.deepEqual(ids('harvest'), ['add-0181'])
  assert.deepEqual(ids('dig'), ['add-0179'])
  assert.equal(word('add-0179').english, 'to dig (soil)')
  assert.equal(english('dig-up-yams'), undefined)
})

test('the two-word fruit entry leaves earlier senses of foʻi in place, and pawpaw reaches papaya', () => {
  for (const q of ['foʻi ʻakau', "fo'i 'akau", 'foi akau', 'foiakau', 'fruit']) {
    assert.deepEqual(ids(q), ['add-0170'])
    assert.equal(search(q).fallback, null)
  }
  for (const q of ['foʻi', "fo'i", 'foi']) {
    assert.deepEqual(ids(q), ['book-v0272', 'add-0167', 'book-v0012', 'book-v0458', 'add-0170', 'add-0155'])
  }
  assert.deepEqual(ids('lose'), ['add-0167'])
  assert.deepEqual(ids('ball'), ['add-0155'])
  for (const q of ['papaya', 'pawpaw']) {
    assert.equal(search(q).fallback, null)
    assert.deepEqual(ids(q), ['add-0172'])
    assert.deepEqual(english(q).entries.map(r => r.id), ['add-0172'])
  }
  assert.deepEqual(word('add-0172').englishPages.map(p => p.headword), ['papaya', 'pawpaw'])
  assert.deepEqual(ids('mahoaa'), ['add-0182'])
  assert.deepEqual(ids('sosisi'), ['add-0187'])
})

test('potato and sweet potato have distinct results and the body word tenga keeps its label', () => {
  assert.deepEqual(ids('potato'), ['add-0177', 'book-v0190'])
  assert.deepEqual(ids('sweet potato'), ['book-v0190'])
  assert.deepEqual(english('potato').entries.map(r => r.display), ['pateta'])
  assert.deepEqual(english('sweet potato').entries.map(r => r.display), ['kumala'])
  assert.deepEqual(ids('tenga'), ['wl-body-054', 'add-0178'])
  assert.deepEqual(ids('seed'), ['add-0178'])
  assert.deepEqual(ids('thigh'), ['wl-body-022', 'wl-body-054'])
  const thigh = word('wl-body-054')
  assert.deepEqual([thigh.kind, thigh.english, thigh.lesson], ['word-list', 'thigh', null])
  assert.ok(thigh.wordList.href)
})

test('the group leaves the pending speaker questions and unsupported extensions out', () => {
  for (const q of ['aggressive', 'pass', 'change', 'ferry', 'raw', 'unripe', 'growth', 'sprout', 'pill', 'grapevine', 'stew']) {
    assert.equal(english(q), undefined, q)
    assert.deepEqual(ids(q), [], q)
  }
  assert.deepEqual(ids('taula'), ['add-0133'])
  assert.deepEqual(ids('rugby'), ['add-0016'])
  assert.deepEqual(ids('shark').map(id => word(id).display), ['ʻanga'])
})
