/**
 * VerbalNounConverterCore — Ch 45.
 *
 * The verbal-noun construction: a normal verb sentence like "Naʻá ne lau
 * ʻa e tohí" becomes a temporal/causal clause "ʻi heʻene lau ʻa e tohí"
 * (when/because he read the book). The preposed pronoun (ne) becomes an
 * 'e-class possessive (ʻene → heʻene) — the doer becomes the "owner" of
 * the verbal noun.
 *
 * The drill turns the original pronoun into the right possessive form.
 * After ʻi, the article he and an ʻe-class possessive are written as one
 * word: heʻeku, heʻene, heʻetau, heʻenau, heʻemau. There is no he before
 * hoʻo and hoʻomou, which stay separate words: ʻi hoʻo ngāue.
 * From book/Chapter-45.md (the pronoun table and the note under it) and
 * Lesson 29, as corrected on 2026-12-24.
 * Picker mechanic.
 */

import PickerCore from './PickerCore'

const OPTIONS = [
  { id: 'heeku',   label: 'heʻeku',   detail: 'my (I → ʻeku, joined to he)' },
  { id: 'hoo',     label: 'hoʻo',     detail: 'your sg. (you → hoʻo, no he)' },
  { id: 'heene',   label: 'heʻene',   detail: 'his/her (he/she → ʻene, joined to he)' },
  { id: 'hetau',   label: 'heʻetau',  detail: 'our incl. (we → ʻetau, joined to he)' },
  { id: 'henau',   label: 'heʻenau',  detail: 'their (they → ʻenau, joined to he)' },
  { id: 'hemau',   label: 'heʻemau',  detail: 'our excl. (we → ʻemau, joined to he)' },
  { id: 'homou',   label: 'hoʻomou',  detail: 'your pl. (you all → hoʻomou, no he)' },
]

const PROMPTS = [
  { tongan: 'Naʻá ne lau ʻa e tohí. → ʻi ___ lau ʻa e tohí',         english: 'when he read the book',            answer: 'heene',  why: 'Pronoun ne (he/she) → possessive ʻene. After ʻi, the article he and ʻene are written as one word: ʻi heʻene + verb.' },
  { tongan: 'Naʻá ku tohi ʻa e tohí. → ʻi ___ tohi ʻa e tohí',       english: 'when I wrote the book',            answer: 'heeku',  why: 'Pronoun ku (I) → possessive ʻeku → heʻeku, one word after ʻi.' },
  { tongan: 'Naʻa nau kai ʻa e meʻakaí. → ʻi ___ kai ʻa e meʻakaí',  english: 'when they ate the food',           answer: 'henau',  why: 'Pronoun nau (they) → possessive ʻenau → heʻenau, one word after ʻi.' },
  { tongan: 'Naʻá ke ngāue ʻi he ngoué. → ʻi ___ ngāue ʻi he ngoué', english: 'when you worked in the garden',     answer: 'hoo',    why: 'Pronoun ke (you sg.) → possessive hoʻo. There is no he before hoʻo: ʻi hoʻo ngāue.' },
  { tongan: 'Naʻa mau langa ʻa e falé. → ʻi ___ langa ʻa e falé',    english: 'when we (excl.) built the house',  answer: 'hemau',  why: 'Pronoun mau (we excl.) → possessive ʻemau → heʻemau, one word after ʻi.' },
  { tongan: 'Naʻa tau fai ʻa e ngāué. → ʻi ___ fai ʻa e ngāué',      english: 'when we (incl.) did the work',     answer: 'hetau',  why: 'Pronoun tau (we incl.) → possessive ʻetau → heʻetau, one word after ʻi.' },
  { tongan: 'Naʻa mou hiva. → ʻi ___ hiva',                          english: 'when you (all) sang',              answer: 'homou',  why: 'Pronoun mou (you pl.) → possessive hoʻomou. Like hoʻo, it has no he in front: ʻi hoʻomou hiva.' },
  { tongan: 'Naʻá ne tō ʻa e ʻakaú. → ʻi ___ tō ʻa e ʻakaú',         english: 'when he planted the tree',         answer: 'heene',  why: 'ne → ʻene → heʻene again, this time with the verb tō (plant).' },
  { tongan: 'Naʻá ku ngāue. → ʻi ___ ngāue',                         english: 'when I worked',                    answer: 'heeku',  why: 'ku → ʻeku → heʻeku, here with an intransitive verb and no object.' },
  { tongan: 'Naʻa tau ako. → ʻi ___ ako',                            english: 'when we (incl.) studied',          answer: 'hetau',  why: 'tau → ʻetau → heʻetau. mau would be heʻemau: we, but not you.' },
  { tongan: 'Naʻe ʻuha. → ʻi ___ ʻuhá',                              english: 'when it rained',                   answer: 'heene',  why: 'Impersonal weather verbs have no real subject, but the verbal noun customarily takes heʻene ("its"), as in ʻi heʻene ʻuhá (Lesson 45).' },
]

export default function VerbalNounConverterCore() {
  return (
    <PickerCore
      options={OPTIONS}
      prompts={PROMPTS}
      question="Which possessive form fills the blank?"
      promptLabel="Convert to verbal noun"
    />
  )
}
