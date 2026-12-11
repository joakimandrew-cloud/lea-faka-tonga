// Answer blocks on English dictionary pages (plan 2026-12-12-english-answer-
// pages). A searched phrase such as "thank you" gets, above the dictionary
// rows its page already lists, the phrases a lesson prints for it, each with its
// English, and links on to the page and lesson that teach it.
//
// The data is src/premium/data/dictionary-english-answers.json. Tongan sits
// between asterisks, spelled as the cited line prints it; it is shown through
// okinafy, as every Tongan string on the site is. Where each string comes from
// is checked by scripts/check-english-answers.mjs, which reads the cited lines.

import { okinafy } from '../../lib/okinafy.js'

const BOOK_SOURCE = /^book\/Chapter-(\d{2})\.md:(\d+)$/

export function answerList(data) {
  return Array.isArray(data?.answers) ? data.answers : []
}

// "book/Chapter-14.md:53" gives { number: 14, href: '/lessons/14' }; any other
// source (the greetings page) gives null.
export function sourceLesson(source) {
  const found = BOOK_SOURCE.exec(String(source || ''))
  if (!found) return null
  const number = Number(found[1])
  return { number, href: `/lessons/${number}`, label: `Lesson ${number}` }
}

// Text with Tongan between asterisks, as display segments.
export function answerSegments(text) {
  return String(text || '')
    .split(/(\*[^*]+\*)/)
    .filter(Boolean)
    .map(part => (part.startsWith('*') && part.endsWith('*') && part.length > 2
      ? { tongan: true, text: okinafy(part.slice(1, -1)) }
      : { tongan: false, text: part }))
}

// Every Tongan string of a text, as written (no okinafy), for the check.
export function answerTongan(text) {
  return [...String(text || '').matchAll(/\*([^*]+)\*/g)].map(found => found[1])
}

// The plain text of a text with Tongan between asterisks, as shown.
export function answerPlain(text) {
  return answerSegments(text).map(segment => segment.text).join('')
}

function shapePhrase(phrase) {
  return {
    tongan: phrase.tongan,
    display: okinafy(phrase.tongan),
    english: phrase.english,
    use: phrase.use || '',
    lesson: (phrase.sources || []).map(sourceLesson).find(Boolean) || null,
  }
}

// The reply (a phrase with reply: true) is the answer to the others, shown
// apart from them so it does not read as one more way to say the English.
function shapeAnswer(answer) {
  const phrases = answer.phrases || []
  const reply = phrases.find(phrase => phrase.reply)
  return {
    slug: answer.slug,
    lead: answerSegments(answer.lead?.text),
    leadPlain: answerPlain(answer.lead?.text),
    phrases: phrases.filter(phrase => !phrase.reply).map(shapePhrase),
    reply: reply ? shapePhrase(reply) : null,
    notes: (answer.notes || []).map(note => answerSegments(note.text)),
    links: (answer.links || []).map(item => ({ to: item.to, label: item.label })),
  }
}

// Sets page.answer on every English page, null where the data has none. An
// answer whose page does not exist is an error: an answer never makes a page,
// so the page has to come from a meaning or an English search word first.
export function attachAnswers(englishPages, data) {
  const bySlug = new Map(englishPages.map(page => [page.slug, page]))
  for (const page of englishPages) page.answer = null
  for (const answer of answerList(data)) {
    const page = bySlug.get(answer.slug)
    if (!page) throw new Error(`The answer for "${answer.slug}" has no English page: tie the English to a row first`)
    if (page.answer) throw new Error(`Two answers for "${answer.slug}"`)
    page.answer = shapeAnswer(answer)
  }
  return englishPages
}
