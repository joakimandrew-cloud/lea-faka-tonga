/**
 * TeOrKePickerCore — Ch 9.
 *
 * Tongan negation splits the connector word by what follows. Use te
 * before a pronoun (ʻikai té u, ʻikai té ke, ʻikai té ne…). Use ke
 * before a verb with no pronoun (impersonals, weather, noun-subject
 * sentences). Pure syntactic rule.
 */

import PickerCore from './PickerCore'

const OPTIONS = [
  { id: 'te', label: 'te', detail: 'before a pronoun' },
  { id: 'ke', label: 'ke', detail: 'before a verb (no pronoun)' },
]

// The connector carries the stress before a one-syllable pronoun (Lesson 9).
const STRESSED = OPTIONS.map(o => o.id === 'te' ? { ...o, fill: 'té' } : o)

const PROMPTS = [
  { tongan: 'ʻOku ʻikai ___ u fiefia.',         english: 'I am not happy.',                              answer: 'te', options: STRESSED, why: 'After ʻikai, use te before the pronoun u. The accent in ʻikai té u shows the stress.' },
  { tongan: 'Naʻe ʻikai ___ matangi.',          english: 'It was not windy.',                            answer: 'ke', why: 'matangi (windy) is a weather verb with no pronoun subject → ke.' },
  { tongan: 'ʻE ʻikai ___ ke ʻalu ki Tonga.',   english: 'You will not go to Tonga.',                    answer: 'te', options: STRESSED, why: 'Here ke is the pronoun “you”. The connector te carries the stress before it, giving ʻikai té ke.' },
  { tongan: 'ʻOku ʻikai ___ momoko.',           english: 'It is not cold.',                              answer: 'ke', why: 'momoko (cold) is a weather verb with no pronoun subject → ke.' },
  { tongan: 'Naʻe ʻikai ___ nau fiefia.',       english: 'They were not happy.',                         answer: 'te', why: 'Pronoun nau (they) follows → te.' },
  { tongan: 'ʻE ʻikai ___ ʻuha ʻapō.',          english: 'It will not rain tonight.',                    answer: 'ke', why: 'ʻuha (to rain): no pronoun subject → ke.' },
  { tongan: 'ʻOku ʻikai ___ ne hela.',          english: 'He is not tired.',                             answer: 'te', options: STRESSED, why: 'The pronoun ne follows the connector. The accent in ʻikai té ne shows the stress.' },
  { tongan: 'Naʻe ʻikai ___ ʻafua ʻaneafi.',    english: 'It was not fine yesterday.',                   answer: 'ke', why: 'ʻafua (fine weather): no pronoun subject → ke.' },
]

export default function TeOrKePickerCore() {
  return (
    <PickerCore
      options={OPTIONS}
      prompts={PROMPTS}
      question="Which connector fills the blank?"
      promptLabel="Sentence"
    />
  )
}
