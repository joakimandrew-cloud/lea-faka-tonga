/**
 * accepted-options.mjs: which of an exercise's options its printed key accepts.
 *
 * The key's own answer comes first (its bold word, else the words in front of the first
 * bracket or full stop, else the option that turns the prompt into the printed sentence).
 * Then come the ones it says are right as well: "(or *x*)", "(Also correct: *x*. ...)",
 * "(also accepted: *x*)", "*x* is also correct", "*x* alone is also right".
 * A word the key only talks about ("*'ita* (angry) is intransitive") is not an answer.
 * Returns the accepted options in the key's order, or [] when the key names none.
 */
const plain = s => String(s ?? '').replace(/\*+/g, '').replace(/[‘’ʻ`]/g, "'").replace(/\s+/g, ' ')
  .replace(/^[\s".,?!…]+|[\s".,?!…]+$/g, '').toLowerCase().trim()
const bare = s => plain(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
// feé is fē with the accent of a definite noun: the long vowel opened into two.
const opened = s => plain(s).normalize('NFD').replace(/([aeiou])\u0304/g, '$1$1').replace(/[\u0300-\u036f]/g, '')

const italics = s => [...s.matchAll(/\*([^*]+)\*/g)].flatMap(m => m[1].split(' / '))

const ALSO = [
  /\(or:?\s+\*([^*]+)\*/gi,
  /also (?:correct|accepted|right):?\s+\*([^*]+)\*/gi,
  /\*([^*]+)\* (?:is|alone is) also (?:correct|right)/gi,
]

export function acceptedOptions(item, options) {
  const key = item.answer ?? ''
  if (!key) return []
  // The first way of comparing that finds an option wins, so *na'á* is not taken for *na'a* when both are offered.
  const find = word => [plain, bare, opened].map(form => options.find(o => form(o) === form(word))).find(Boolean) ?? null
  const all = words => words.map(find).filter(Boolean)

  let main = all([...key.matchAll(/\*\*([^*]+)\*\*/g)].map(m => m[1])).slice(0, 1)
  if (!main.length) main = all(italics(key.split(/\(|\*?\.(?:\s|$)|;/)[0] + '*'.repeat((key.split(/\(|\*?\.(?:\s|$)|;/)[0].match(/\*/g) ?? []).length % 2)))
  if (!main.length) {
    const filled = o => bare((item.prompt ?? '').replace(/\*?\s*\([^()]*\)\s*$/, '').replace(/(?:\\?_){3,}/, plain(o)))
    const sentence = italics(key).map(bare)
    main = options.filter(o => sentence.includes(filled(o))).slice(0, 1)
  }
  if (!main.length) return []
  const also = ALSO.flatMap(re => all([...key.matchAll(re)].map(m => m[1])))
  return [...new Set([...main, ...also])]
}
