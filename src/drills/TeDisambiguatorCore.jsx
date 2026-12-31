/**
 * TeDisambiguatorCore — Ch 51.
 *
 * The word te wears three different hats:
 *   1. Future tense marker (Ch 2) — té + pronoun + verb (Té u ʻalu).
 *   2. Negation connector (Ch 9) — ʻikai te + pronoun (ʻOku ʻikai té u).
 *   3. Impersonal pronoun (Ch 51) — te / kita meaning "one" in general.
 *
 * Position and surrounding context disambiguate. Sentence-initial te is
 * the future TM; te right after ʻikai is the connector; te following
 * ke (subordinator) or other contexts is impersonal.
 */

import PickerCore from './PickerCore'

const OPTIONS = [
  { id: 'future',  label: 'future TM',  detail: 'té + pronoun + verb (Lesson 2)' },
  { id: 'neg',     label: 'negation connector', detail: 'after ʻikai (Lesson 9)' },
  { id: 'impersonal', label: 'impersonal',  detail: '"one" in general (Lesson 51)' },
]

const PROMPTS = [
  { tongan: 'Té u ʻalu.', focusWord: 0,                                           english: 'I will go.',                                         answer: 'future',     why: 'te at the start of the sentence + pronoun u + verb = future tense. The Lesson 2 pattern.' },
  { tongan: 'ʻOku ʻikai té u fiefia.', focusWord: 2,                                 english: 'I am not happy.',                                   answer: 'neg',        why: 'te right after ʻikai is the negation connector. ʻikai te + pronoun is the standard negative skeleton.' },
  { tongan: 'ʻOku ʻikai totonu ke te tokanga pē kiate kita.', focusWord: 4,       english: 'One should not attend only to oneself.',             answer: 'impersonal', why: 'te here is the impersonal pronoun "one": not the future TM and not the negation connector. Paired with kita (postposed "oneself").' },
  { tongan: 'Té ke ʻalu.', focusWord: 0,                                           english: 'You will go.',                                    answer: 'future',     why: 'Sentence-initial té + pronoun ke = future tense.' },
  { tongan: 'ʻE ʻikai te nau haʻu ʻapongipongi.', focusWord: 2,                                english: 'They will not come tomorrow.',                                answer: 'neg',        why: 'te after ʻikai → negation connector. (The future-negative also embeds te here.)' },
  { tongan: 'ʻOkú te fie ʻalu ka ʻoku ʻikai té te lava.', focusWord: 8,              english: 'One wants to go but one cannot.',                    answer: 'impersonal', why: 'The first and last te mean “one”. The middle té follows ʻikai and introduces the negative clause.' },
  { tongan: 'Te tau hiva mo Mele ʻapō.', focusWord: 0,                                         english: 'We will sing with Mele tonight.',                                      answer: 'future',     why: 'Sentence-initial Te + pronoun tau (we incl.) = future.' },
]

export default function TeDisambiguatorCore() {
  return (
    <PickerCore
      options={OPTIONS}
      prompts={PROMPTS}
      question="Which job does the underlined word do here?"
      promptLabel="Sentence"
    />
  )
}
