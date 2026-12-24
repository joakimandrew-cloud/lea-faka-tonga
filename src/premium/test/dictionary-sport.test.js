// Sport and games. Exercise both directions, the ordinary unmarked keyboard and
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
  ['add-0151', 'sport', 'sipoti', 'sport', 'noun'],
  ['add-0152', 'team', 'timi', 'team', 'noun'],
  ['add-0153', 'club', 'kalapu', 'club (an association)', 'noun'],
  ['cw-0366', 'play', 'vaʻinga', 'to play (a game)', 'verb'],
  ['add-0154', 'competition', 'feʻauhi', 'competition', 'noun'],
  ['add-0155', 'ball', 'foʻi pulu', 'ball (for sport)', 'noun'],
  ['add-0156', 'dodge', 'kalo', 'to dodge (move aside)', 'verb'],
  ['add-0157', 'penalty', 'tautea', 'penalty, punishment', 'noun'],
  ['add-0158', 'goal', 'kolo', 'goal (in football)', 'noun'],
  ['add-0159', 'serve', 'teka', 'to serve (in tennis)', 'verb'],
  ['add-0160', 'tennis', 'tenisi', 'tennis', 'noun'],
  ['add-0161', 'racket', 'pate', 'racket (for tennis)', 'noun'],
  ['add-0162', 'cricket', 'kilikiti', 'cricket (the sport)', 'noun'],
  ['add-0163', 'cricket bat', 'pate', 'bat (for cricket)', 'noun'],
  ['add-0164', 'wicket', 'kolo', 'wicket (in cricket)', 'noun'],
  ['add-0165', 'race', 'lova', 'to race', 'verb'],
  ['add-0166', 'win', 'ikuna', 'to win', 'verb'],
  ['add-0167', 'lose', 'foʻi', 'to lose (a contest)', 'verb'],
  ['add-0168', 'champion', 'hau', 'champion', 'noun'],
  ['add-0169', 'prize', 'pale', 'prize, reward', 'noun'],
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
const usedIn = new Map([['cw-0366', 24]])

test('all 20 sport and games meanings have direct results, precise links and distinct supporting works', () => {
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
    // The two directions of one dictionary count as one work for penalty.
    assert.equal(works.length, query === 'penalty' ? 3 : 2)
    if (query === 'sport') assert.deepEqual(ids(query), ['book-v0176', id])
    else assert.equal(ids(query)[0], id)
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

test('game, play and sport refer to the right use and the right lesson', () => {
  const [noun, verb] = index.pageBySlug.get('vainga').entries
  assert.deepEqual([noun.id, noun.english, noun.partOfSpeech, noun.lesson.number], ['book-v0176', 'game', 'noun', 10])
  assert.deepEqual([verb.id, verb.partOfSpeech, verb.lesson.href], ['cw-0366', 'verb', '/lessons/24'])
  assert.match(lessons[10].split('\n')[172], /va'inga.*noun.*game/)
  assert.match(lessons[24].split('\n')[227], /fie va'inga/)
  assert.match(lessons[27].split('\n')[147], /va.ingá.*study and sport/)
  assert.match(lessons[40].split('\n')[47], /va'inga.*We played/)
  for (const form of ['vaʻinga', "va'inga", 'vainga']) assert.deepEqual(ids(form), [noun.id, verb.id])
  assert.deepEqual(ids('game'), [noun.id])
  assert.deepEqual(ids('play'), [verb.id])
  assert.deepEqual(english('sport').entries.map(r => r.id), ['add-0151', noun.id])
  assert.deepEqual(english('sports').entries.map(r => r.id), ['add-0151'])
  assert.equal(english('athletics'), undefined)
})

test('cricket and tennis equipment, games and the animal stay distinct', () => {
  assert.deepEqual(ids('pate'), ['add-0161', 'add-0163'])
  for (const [query, id] of [['cricket bat', 'add-0163'], ['tennis racket', 'add-0161'], ['flying fox', 'add-0150']]) {
    assert.deepEqual(ids(query), [id])
    assert.equal(search(query).fallback, null)
    assert.deepEqual(english(query).entries.map(row => row.id), [id])
  }
  assert.deepEqual(ids('tennis'), ['add-0160', 'add-0161'])
  assert.deepEqual(ids('cricket'), ['add-0162', 'add-0163'])
  assert.deepEqual(ids('bat'), ['add-0163', 'add-0150'])
  assert.deepEqual(english('bat').entries.map(row => row.display), ['peka', 'pate'])
  assert.deepEqual(ids('serve'), ['add-0159'])
  assert.equal(english('penalty kick'), undefined)
})

test('the full expression for a ball, the two uses of foʻi and the marks in haʻu matter', () => {
  for (const typed of ['ball', 'foʻi pulu', "fo'i pulu", 'foi pulu', 'foipulu']) assert.deepEqual(ids(typed), ['add-0155'])
  assert.deepEqual(index.pageBySlug.get('pulu').entries.map(r => r.english), ['cow', 'blue', 'beef'])
  assert.deepEqual(index.pageBySlug.get('foi').entries.map(r => r.english), ['single, individual item', 'to lose (a contest)'])
  assert.deepEqual(ids('foʻi').slice(0, 2), ['book-v0272', 'add-0167'])
  assert.deepEqual(ids('hau'), ['add-0168', 'book-v0055'])
  for (const form of ['haʻu', "ha'u"]) assert.deepEqual(ids(form), ['book-v0055', 'add-0168'])
  assert.deepEqual(ids('prize'), ids('reward'))
  assert.deepEqual(ids('penalty'), ids('punishment'))
  assert.deepEqual(ids('win'), ['add-0166'])
  assert.deepEqual(ids('lose'), ['add-0167'])
  assert.deepEqual(ids('rugby'), ['add-0016'])
  assert.equal(word('add-0016').display, 'ʻakapulu')
  assert.deepEqual(ids('pass'), [])
  assert.deepEqual(ids('aggressive'), [])
})

test('all three examples of kolo still belong to town in Lesson 6', () => {
  const [town, goal, wicket] = index.pageBySlug.get('kolo').entries
  assert.deepEqual(ids('kolo'), [town.id, goal.id, wicket.id])
  assert.deepEqual([town.id, town.english, town.lesson.number], ['book-v0128', 'town', 6])
  assert.deepEqual(ids('goal'), [goal.id])
  assert.deepEqual(ids('wicket'), [wicket.id])
  const pairs = drawExamples()
  assert.deepEqual(pairs[town.id].map(pair => pair.line), [33, 83, 142])
  for (const pair of pairs[town.id]) {
    assert.equal('*' + pair.tongan + '* ' + pair.english, lessons[6].split('\n')[pair.line - 1])
    assert.equal(pair.tongan.slice(...pair.at), 'kolo')
  }
  for (const [id] of cases) assert.equal(pairs[id], undefined)
})

test('a multi-sense example requires one review of the exact set and the exact printed line', () => {
  const [town, goal, wicket] = index.pageBySlug.get('kolo').entries.map(row => ({ ...row, lesson: row.lesson?.number ?? null }))
  const lines = lessons[6].split('\n')
  const others = [goal, wicket].map(row => ({ id: row.id, meaning: row.english }))
  const rule = { owner: town.id, meaning: town.english, others, lesson: 6, lines: { 33: lines[32] } }
  const keep = (peers = [goal, wicket], reviews = [rule], text = lines) => selectExamples({
    rows: [town, ...peers], lessons: { 6: text.join('\n') }, reviewedOverlaps: reviews,
  })[town.id]?.map(pair => pair.line) || []
  assert.deepEqual(keep(), [33])
  assert.deepEqual(keep([wicket, goal]), [33])
  for (const peers of [[goal], [wicket], [goal, goal], [goal, wicket, { ...goal, id: 'extra' }],
    [{ ...goal, english: '' }, wicket], [goal, { ...wicket, id: 'changed' }]]) {
    assert.deepEqual(keep(peers), [])
  }
  for (const change of [{ owner: '' }, { meaning: '' }, { lesson: 0 }, { lines: {} }, { others: [others[0], others[0]] }]) {
    assert.deepEqual(keep(undefined, [{ ...rule, ...change }]), [])
  }
  const separate = others.map(other => ({ ...rule, others: [other] }))
  assert.deepEqual(keep(undefined, separate), [])
  const edited = [...lines]
  edited[32] = edited[32].replace('* ', '*  ')
  assert.notEqual(edited[32], lines[32])
  assert.deepEqual(keep(undefined, undefined, edited), [])
})
