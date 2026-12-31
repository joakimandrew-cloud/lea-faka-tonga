/**
 * ArticlePickerCore — Ch 8.
 *
 * Three fills compete. In ʻa e, ʻa marks focus and e is the article.
 * After ʻi, ki and mei the definite article is he. The drill asks the
 * student to read both meaning (definite or not?) and position (after
 * a preposition or not?).
 */

import PickerCore from './PickerCore'

const OPTIONS = [
  { id: 'ha',  label: 'ha',   detail: 'a / some (indefinite)' },
  { id: 'ae',  label: 'ʻa e', detail: 'focus marker ʻa + article e' },
  { id: 'he',  label: 'he',   detail: 'the (after ʻi/ki/mei)' },
]

const PROMPTS = [
  { tongan: 'ʻOku ou fiemaʻu ___ vai.',                english: 'I want some water.',                  answer: 'ha', why: 'Indefinite: any water at all → ha.' },
  { tongan: 'Naʻá ke kai ___ mā?',                     english: 'Did you eat the bread?',              answer: 'ae', why: 'The focus marker ʻa comes before the definite article e. Together they fill the gap.' },
  { tongan: 'Té u ʻalu ki ___ fale.',                  english: 'I will go to the house.',             answer: 'he', why: 'After ki (and ʻi, mei), the definite article takes the form he: ki he fale.' },
  { tongan: 'ʻOkú ke fiemaʻu ___ ika?',                english: 'Do you want some fish?',              answer: 'ha', why: 'A question about an unspecified fish: indefinite → ha.' },
  { tongan: 'Naʻá ku nofo ʻi ___ fale kai.',           english: 'I stayed in the cafeteria.',          answer: 'he', why: 'After ʻi, definite uses he, not ʻa e. ʻi he fale kai.' },
  { tongan: 'ʻOku ou fiemaʻu ___ taló.',               english: 'I want the taro. (a specific amount)', answer: 'ae', why: 'This particular taro takes the focus marker ʻa and the article e.' },
  { tongan: 'Naʻa mau haʻu mei ___ kolo.',             english: 'We came from the town.',              answer: 'he', why: 'After mei, the definite article is he. mei he kolo.' },
  { tongan: 'Naʻá ku kai ___ talo.',                   english: 'I ate some taro.',                    answer: 'ha', why: 'Indefinite: some taro, not "the taro" → ha.' },
  { tongan: 'Tokoni ki ___ faiako.',                   english: 'Help the teacher.',                   answer: 'he', why: 'After ki, definite article is he → ki he faiako.' },
  { tongan: 'Naʻa mau fiemaʻu ___ kava.',              english: 'We wanted some kava.',                answer: 'ha', why: 'Indefinite: some kava → ha. (No specific bowl in mind.)' },
]

export default function ArticlePickerCore() {
  return (
    <PickerCore
      options={OPTIONS}
      prompts={PROMPTS}
      question="What fills the gap?"
      promptLabel="Sentence"
    />
  )
}
