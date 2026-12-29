/**
 * Lesson audio: which Tongan text on a lesson page has a recorded clip, and the
 * one player the whole page shares.
 *
 * src/data/lesson-audio.json lists the clips per lesson, { "2": { "te ke kai":
 * "lesson02-001" } }, and is written by scripts/build-lesson-audio.mjs. Only
 * clips Andrew has listened to and kept belong in the committed copy. Text with
 * no clip gets no button. "shared" lists the same clips by exact words, so a word
 * recorded for one lesson also plays in another. Lessons with no clips of their own stay silent.
 */
import clips from '@app/data/lesson-audio.json'

/**
 * The matching key of a Tongan phrase. It must give the same answer as key() in
 * reviews/lesson-audio-from-video-2026-12-21/match.py, which named the clips:
 * accents and punctuation do not count, macrons and the fakauʻa do, and a
 * question never matches its statement.
 */
export function audioKey(text) {
  return String(text ?? '')
    .toLowerCase().replaceAll('*', '')
    .normalize('NFD').replaceAll('\u0301', '').normalize('NFC')
    .replace(/[ʻ‘’`]/g, "'")
    .replace(/[^\p{L}\p{N}_'?]+/gu, ' ').replaceAll('?', ' ? ')
    .split(/\s+/)
    .map(word => (word === '?' ? word : word.replace(/'+$/, '')))
    .filter(Boolean)
    .join(' ')
}

/** The address of the clip for this text: this lesson's own, else the same words from another lesson, or null. */
export function clipFor(lesson, text, source = clips) {
  const list = Number(lesson) ? source[String(lesson)] : null
  const key = list ? audioKey(text) : ''
  if (!key) return null
  if (Object.hasOwn(list, key)) return address(lesson, list[key])
  const words = exactWords(text)
  return source.shared && Object.hasOwn(source.shared, words) ? address(...source.shared[words]) : null
}

const address = (lesson, id) => `${import.meta.env.BASE_URL}audio/lessons/${String(lesson).padStart(2, '0')}/${id}.mp3`

/**
 * The words with their accents, for a clip recorded for another lesson: falé is not fále.
 * It must give the same answer as exact() in scripts/build-lesson-audio.mjs.
 */
export function exactWords(text) {
  return String(text ?? '').toLowerCase().normalize('NFC').replace(/[ʻ‘’`]/g, "'").replace(/[^\p{L}\p{N}_'?]+/gu, ' ').replaceAll('?', ' ? ').trim().replace(/\s+/g, ' ')
}

/** The whole Tongan sentence of a line that stops for an English gloss: "*Té u tangutu* *(sit down)* *pē hē.*" */
export function splitPhrase(line) {
  const closed = /^\*([^*]+)\*\s+\*\([^)*]*\)([.?!])\*(?!\s*\*)/.exec(String(line ?? '')) // "*Naʻá ku lele ʻi hala* *(road).*"
  if (closed) return closed[1] + closed[2]
  const joined = String(line ?? '').replace(/\*\s+\*\([^)*]*\)([.?!]?)\*\s+\*/g, '$1 ')
  return joined === line ? null : /^\*([^*]+)\*/.exec(joined)?.[1] ?? null
}

/** A paragraph that is an example: it opens with a whole Tongan sentence, or sets one form against another with an arrow. */
export function isExampleLine(text) {
  const line = String(text ?? '')
  if (/Lesson \d/.test(line)) return false
  return /^\*[^*]+[.?!]\*/.test(line) || /^\*[^*]+\*\s*→/.test(line) || splitPhrase(line) !== null
}

let player = null
let current = null

/** Play one clip. A clip already playing stops first; report hears 'playing', 'idle' or 'failed'. */
export function playClip(src, report) {
  player ??= new Audio()
  if (current) current('idle')
  current = report
  const mine = state => { if (current === report) { current = null; report(state) } }
  player.onended = () => mine('idle')
  player.onerror = () => mine('failed')
  player.src = src
  report('playing')
  // A newer tap rejects the older play() with AbortError, which is not a failure.
  player.play().catch(error => { if (error?.name !== 'AbortError') mine('failed') })
}

/** Stop the clip this button started, for when its page goes away. */
export function stopClip(report) {
  if (!report || current !== report) return
  current = null
  player.pause()
}
