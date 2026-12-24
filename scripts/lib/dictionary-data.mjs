// Node-side loader for the dictionary's pages (plan 2026-11-18-dictionary-
// search-and-word-pages). The React pages get the same data through
// src/premium/lib/dictionary-data.js; both call buildDictionaryIndex() in
// src/premium/lib/dictionary-pages.js, so a script and the site never disagree.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { okinafy } from '../../src/lib/okinafy.js'
import { buildDictionaryIndex } from '../../src/premium/lib/dictionary-pages.js'
import { selectExamples } from '../../src/premium/lib/dictionary-examples.js'
import { courseWordRows } from '../../src/premium/lib/dictionary-course-words.js'
import { entryLesson, FIRST_LESSON, LAST_LESSON } from '../../src/premium/lib/course-dictionary.js'

// DICTIONARY_APP_ROOT points the data, the book copy and dist/ at another folder
// with the same layout (used to prove check:dictionary fails on broken data).
export const APP_ROOT = process.env.DICTIONARY_APP_ROOT
  ? path.resolve(process.env.DICTIONARY_APP_ROOT)
  : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
export const EXAMPLES_FILE = 'src/premium/data/dictionary-examples.json'
export const ENGLISH_TSV_FILE = 'src/premium/data/dictionary-english.tsv'
export const ADDITIONS_FILE = 'src/premium/data/dictionary-additions.json'
// Words the lessons use that the course word list leaves out (plan
// 2026-11-18-dictionary-course-words). Read by the dictionary only.
export const COURSE_WORDS_FILE = 'src/premium/data/dictionary-course-words.json'
export const ENGLISH_KEYS_FILE = 'src/premium/data/dictionary-english-keys.json'
// Answer blocks on English pages (plan 2026-12-12-english-answer-pages).
export const ANSWERS_FILE = 'src/premium/data/dictionary-english-answers.json'
// Why each added word, each course word and each English search word is in the
// dictionary: the sources and the support. Read by scripts and tests only; the app never
// imports it, so none of it is in what a browser loads.
export const EVIDENCE_FILE = 'scripts/dictionary-evidence.json'

const readJson = (root, file) => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'))

export function chapterFile(number) {
  return `book/Chapter-${String(number).padStart(2, '0')}.md`
}

export function readDictionarySources(root = APP_ROOT) {
  return {
    vocabulary: readJson(root, 'src/data/book-vocabulary.json'),
    wordLists: readJson(root, 'src/premium/data/word-lists.json'),
    courseWords: readJson(root, COURSE_WORDS_FILE),
    // Added words and English search words (DECISIONS.md 2026-11-18).
    additions: readJson(root, ADDITIONS_FILE),
    englishKeys: readJson(root, ENGLISH_KEYS_FILE),
    answers: readJson(root, ANSWERS_FILE),
    chapters: readJson(root, 'src/data/chapters.json'),
  }
}

export function readDictionaryEvidence(root = APP_ROOT) {
  return readJson(root, EVIDENCE_FILE)
}

// Every string of the evidence file that names a source or a place in one, or
// explains the file: the note, each citation of an added word or a course word, and the source
// and location of an English search word's support. A support that quotes a
// row's own meaning is the site's own data and is not in this list. None of
// these may be in the built site (check-dictionary-pages.mjs).
export function evidenceStrings(evidence) {
  const strings = []
  if (evidence?.note) strings.push(evidence.note)
  for (const item of evidence?.additions || []) strings.push(...(item.sources || []))
  for (const item of evidence?.courseWords || []) strings.push(...(item.sources || []))
  for (const item of evidence?.englishKeys || []) {
    if (item.support?.source) strings.push(item.support.source)
    if (item.support?.location) strings.push(item.support.location)
  }
  return [...new Set(strings.map(text => String(text).trim()).filter(Boolean))]
}

// A word as it can be looked for in a lesson: marks as the site shows them
// (okinafy), lowercase, the acute stress accent set aside (a lesson prints one
// inside a sentence and the data stores the word without it). A macron stays.
const lessonForm = text => okinafy(String(text)).normalize('NFD').replace(/\u0301/g, '').normalize('NFC').toLowerCase()

// Does the lesson's markdown hold the word, as a whole word? Used by the check
// that every course word stands in the lesson its page links to.
export function lessonHoldsWord(markdown, tongan) {
  const word = lessonForm(tongan).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  if (!word) return false
  return new RegExp(`(?<![\\p{L}\\p{M}ʻ'])${word}(?![\\p{L}\\p{M}ʻ'])`, 'u').test(lessonForm(markdown))
}

export function readLessons(root = APP_ROOT) {
  const lessons = {}
  for (let number = FIRST_LESSON; number <= LAST_LESSON; number += 1) {
    lessons[number] = fs.readFileSync(path.join(root, chapterFile(number)), 'utf8')
  }
  return lessons
}

// These rules distinguish identical spellings in specific printed examples.
// The Lesson 6 rule also keeps the line explaining fale in a compound.
// These are checks on the exact lines in the book, never a source of examples.
// Changing any meaning, the competing rows, the line or its text cancels the match.
const REVIEWED_OVERLAPS = [
  {
    owner: 'book-v0265', meaning: 'and (in compound numbers)', other: 'cw-0358', otherMeaning: 'bread',
    lesson: 20,
    lines: {
      41: '*hongofulu mā taha*. eleven (ten and one)',
      43: '*hongofulu mā fā*. fourteen (ten and four)',
      60: '*teau nimangofulu mā ono*. one hundred and fifty-six',
    },
  },
  {
    owner: 'book-v0296', meaning: 'buy', other: 'add-0026', otherMeaning: 'to sell',
    lesson: 21,
    lines: { 82: "*'E lava 'e Pita 'o fakatau 'a e me'akaí?* Can Pita buy the food? (*fakatau* = buy)" },
  },
  {
    owner: 'book-v0662', meaning: 'paper', other: 'add-0073', otherMeaning: 'pepper (seasoning)',
    lesson: 46,
    lines: { 121: "*la'i pepa*. a sheet/piece of paper" },
  },
  {
    owner: 'book-v0126', meaning: 'house, building', other: 'cw-0359', otherMeaning: 'restaurant',
    lesson: 6, component: 'fale',
    lines: { 53: '*fale kai*. cafe, restaurant (lit. "house eat," a building for eating)' },
  },
  {
    owner: 'book-v0640', meaning: 'collect, gather', other: 'add-0097', otherMeaning: 'to add (numbers)',
    lesson: 26,
    lines: { 142: "*Na'a nau tānaki 'a e pa'anga ma'a Tēvita.* They collected money for Tēvita." },
  },
  {
    owner: 'book-v0173', meaning: 'read', other: 'add-0102', otherMeaning: 'to count',
    lesson: 10,
    lines: {
      147: "*Na'á ke lau ha tohi kau ki he akó?* Did you read a book about the school?",
      149: "*Na'á ku lau ha tohi kau ki Tonga.* I read a book about Tonga.",
    },
  },
  {
    owner: 'book-v0175', meaning: 'book; write', other: 'cw-0361', otherMeaning: 'letter (correspondence)',
    lesson: 10,
    lines: { 149: "*Na'á ku lau ha tohi kau ki Tonga.* I read a book about Tonga." },
  },
  {
    owner: 'book-v0097', meaning: 'sunny', other: 'cw-0363', otherMeaning: 'sun',
    lesson: 4,
    lines: { 104: "*'Oku la'ā he 'ahó ni.* It is sunny today." },
  },
  {
    owner: 'cw-0360', meaning: 'language', other: 'book-v0059', otherMeaning: 'speak',
    lesson: 4,
    lines: { 26: "*Na'a mau ako lea 'anenai.* We studied language a little while ago." },
  },
  {
    owner: 'book-v0193', meaning: 'month', other: 'cw-0364', otherMeaning: 'moon',
    lesson: 11,
    lines: { 175: "*'I he māhina feé?* In which month?" },
  },
  {
    owner: 'book-v0128', meaning: 'town',
    others: [
      { id: 'add-0158', meaning: 'goal (in football)' },
      { id: 'add-0164', meaning: 'wicket (in cricket)' },
    ],
    lesson: 6,
    lines: {
      33: "*Na'a mau ngāue 'i kolo.* We worked in town.",
      83: "*'Oku mau ngāue 'i kolo.* We work in town.",
      142: "*Na'á ku 'i kolo.* I was in town. (Lit. \"Was-I in town\")",
    },
  },
  {
    owner: 'book-v0141', meaning: 'from',
    others: [
      { id: 'cw-0367', meaning: 'breadfruit' },
      { id: 'cw-0376', meaning: 'almost, nearly (lighter form of meimei)' },
    ],
    lesson: 7,
    lines: {
      35: "*Na'a mau 'alu mei 'api ki kolo 'aneafi.* We went from home to town yesterday.",
      213: "*Na'á ke ha'u mei Fisi?* Did you come from Fiji?",
    },
  },
  {
    owner: 'book-v0243', meaning: 'plant, sow', other: 'cw-0370', otherMeaning: 'to fall',
    lesson: 17,
    lines: {
      138: "*Ko e fai 'eku tō mānioke.* I am planting cassava. (Lit. \"It is the doing of my planting cassava.\") (*tō* = plant; *mānioke* = cassava)",
      139: "*Ko e fai 'eku tō kumala.* I am planting sweet potato. (Lit. \"It is the doing of my planting sweet potato.\")",
    },
  },
  {
    owner: 'book-v0435', meaning: 'so! (discovery)', other: 'cw-0371', otherMeaning: 'to hit, strike, chop',
    lesson: 34,
    lines: {
      160: "*Tā ne 'ikai té ke 'alu.* So you did not go after all.",
      162: "*Tā 'oku mo'oni.* So it is true. (I see now that it is true.)",
    },
  },
  {
    owner: 'book-v0054', meaning: 'return, go back', other: 'cw-0373', otherMeaning: 'also, too (as well)',
    lesson: 1,
    lines: {
      118: "*Na'á ku foki.* I returned.",
    },
  },
  {
    owner: 'book-v0497', meaning: 'inside, interior', other: 'cw-0374', otherMeaning: 'to want, be willing',
    lesson: 40,
    lines: {
      13: "*'i he loto katō*. inside the basket (Lit. \"at the interior basket\")",
      21: "*'i loto falé*. inside the house",
      46: "*Na'e tuku 'a e helé 'i loto falé.* The knife was put inside the house.",
    },
  },
  {
    owner: 'book-v0111', meaning: 'please', other: 'cw-0375', otherMeaning: 'front, ahead of (as in ki muʻa)',
    lesson: 5,
    lines: {
      119: "*Ha'u mu'a!* Please come!",
      127: "*Nofo mu'a!* Please stay!",
      129: "*Mou ō mu'a!* Please go! (for a group of three or more)",
    },
  },
  {
    owner: 'cw-0370', meaning: 'to fall', other: 'book-v0243', otherMeaning: 'plant, sow',
    lesson: 27,
    lines: {
      160: "*Na'á ku meimei tō 'anepō.* I almost fell last night. (this *tō* means \"fall\", a different sense from Lesson 17's *tō* \"plant\")",
    },
  },
  {
    owner: 'cw-0373', meaning: 'also, too (as well)', other: 'book-v0054', otherMeaning: 'return, go back',
    lesson: 30,
    lines: {
      132: "*'Ilonga ha kolo 'oku mau 'i ai, 'oku 'i ai foki mo e 'Otuá.* Whatever town we are in, God is also there.",
    },
  },
  {
    owner: 'cw-0376', meaning: 'almost, nearly (lighter form of meimei)',
    others: [
      { id: 'book-v0141', meaning: 'from' },
      { id: 'cw-0367', meaning: 'breadfruit' },
    ],
    lesson: 27,
    lines: {
      164: "*Kuó ne mei foki mai.* He has nearly come back.",
      166: "*Kuo mei 'osi 'a e ngāué.* The work is almost finished.",
    },
  },
]

// The example pairs, drawn fresh from the app's book copy.
export function drawExamples(root = APP_ROOT) {
  const { vocabulary } = readDictionarySources(root)
  const rows = vocabulary.map(row => ({ id: row.id, tongan: row.tongan, english: row.english, lesson: entryLesson(row) }))
  // Word-list rows take no sentence (no lesson teaches them), but a word-list
  // row that shares a page with a course row can still block a sentence.
  // The same holds for an added word. A course word carries its lesson, so it
  // takes sentences exactly as a course row does.
  const { wordLists, additions, courseWords } = readDictionarySources(root)
  for (const row of wordLists.entries) if (!row.course_id) rows.push({ id: row.id, tongan: row.tongan, english: row.english, lesson: null })
  // A word with found_in is printed by no lesson page, so it takes no sentence (lesson null) and can only block one.
  for (const row of courseWordRows(courseWords)) rows.push({ id: row.id, tongan: row.tongan, english: row.english, lesson: row.found_in ? null : entryLesson({ chapter: row.lesson }) })
  for (const row of additions.entries) rows.push({ id: row.id, tongan: row.tongan, english: row.english, lesson: null })
  return selectExamples({ rows, lessons: readLessons(root), reviewedOverlaps: REVIEWED_OVERLAPS })
}

// The index as the site builds it, from the files on disk.
export function loadDictionaryIndex(root = APP_ROOT) {
  const examples = readJson(root, EXAMPLES_FILE).examples
  return buildDictionaryIndex({ ...readDictionarySources(root), examples })
}

export function examplesFileText(examples) {
  return `${JSON.stringify({
    note: 'Generated by scripts/build-dictionary-data.mjs from book/Chapter-NN.md. Each pair is one printed line of the lesson that teaches the row. Do not edit by hand.',
    examples,
  }, null, 1)}\n`
}

// headword, the rows it came from, the sense text of each row, and where the
// headword came from for each row: "meaning" (a sense of the row's own
// meaning; sense_text is that sense) or "search word" (an English search word
// tied to the row in dictionary-english-keys.json; sense_text is then the
// row's meaning in full, which does not hold the word).
export function englishTsvText(index) {
  const lines = ['headword\tslug\trows\tsense_text\torigin']
  for (const page of index.english) {
    lines.push([
      page.headword,
      page.slug,
      page.sources.map(source => source.rowId).join(' | '),
      page.sources.map(source => source.senseText).join(' | '),
      page.sources.map(source => source.origin).join(' | '),
    ].join('\t'))
  }
  return `${lines.join('\n')}\n`
}
