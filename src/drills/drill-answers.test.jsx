import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { gradeSentence } from './sentence-builder-grade'
import { F8_1, F8_2 } from '../premium/figures/08'
import ArticlePickerCore from './ArticlePickerCore'
import BeforeAfterPickerCore from './BeforeAfterPickerCore'
import KaOrKaePickerCore from './KaOrKaePickerCore'
import PronounParadigmCore from './PronounParadigmCore'
import ReadItBackCore from './ReadItBackCore'
import TeOrKePickerCore from './TeOrKePickerCore'
import TmByContextPickerCore from './TmByContextPickerCore'
import VocabClozeCore from './VocabClozeCore'
import PermissionHopeCore from './PermissionHopeCore'
import PluralMarkerPickerCore from './PluralMarkerPickerCore'
import QuestionAnswerMatchCore from './QuestionAnswerMatchCore'
import RelativeAiPickerCore from './RelativeAiPickerCore'
import ShouldOrMustPickerCore from './ShouldOrMustPickerCore'
import SinceAfterCore from './SinceAfterCore'

function completions({ props: { prompts, options } }) {
  return prompts.map(prompt => {
    const answer = (prompt.options ?? options).find(option => option.id === prompt.answer)
    return prompt.tongan.replace('___', answer.fill ?? answer.label)
  })
}

describe('the sentence shown after a correct choice', () => {
  it('inserts the focus marker once and keeps the optional text out of the sentence', () => {
    const answers = completions(SinceAfterCore())
    expect(answers).toContain('hili ʻa e pekia ʻa Mosesé.')
    expect(answers.filter(s => s.startsWith('talu '))).toHaveLength(4)
    expect(answers.filter(s => s.startsWith('talu mei '))).toHaveLength(1)
    expect(answers.join(' ')).not.toMatch(/\(mei\)|mei mei|ʻa ʻa/)
  })

  it('keeps the second ke only for the two second-person prompts', () => {
    const answers = completions(ShouldOrMustPickerCore())
    expect(answers).toHaveLength(8)
    expect(answers.filter(s => s.includes('ke ke '))).toEqual([
      'ʻoku totonu ke ke lotu.', 'kuo pau ke ke ngāue.',
    ])
    for (const answer of answers) expect(answer).toMatch(/^(ʻoku totonu|kuo pau) ke (?!ke ke )/)
  })

  it('puts the definitive accent at the end of each relative group, without changing medial ai', () => {
    const answers = completions(RelativeAiPickerCore())
    expect(answers).toHaveLength(7)
    expect(answers.slice(0, 6)).toEqual([
      'Ko e fale eni ʻokú ne ngāue aí.',
      'Ko e kolo ia naʻá ku haʻu mei aí.',
      'Ko e tamasiʻi ia naʻá ku lea ki aí.',
      'Ko e fale lotu eni ʻoku mau lotu aí.',
      'Ko e motu ia naʻá ku haʻu mei aí.',
      'Ko e meʻa ia naʻá ku fakakaukau ki aí.',
    ])
    expect(answers[6]).toMatch(/ ai ʻa Mele\.$/)
  })

  it('keeps six questions and six replies without the unmatched arrival examples', () => {
    const board = renderToStaticMarkup(<QuestionAnswerMatchCore />)
    expect(board.match(/class="pcs-btn-label"/g)).toHaveLength(12)
    expect(board).not.toContain('tau mai')
    expect(board).toContain('He fitú.')
    expect(board).toContain('Tau kamata he valú.')
  })

  it('marks the stress before u, keeps plain ke before nau and preserves the warning', () => {
    const answers = completions(PermissionHopeCore())
    expect(answers).toContain('Tuku ké u fakamahino atu.')
    expect(answers).toContain('Tuku ké u nofo heni.')
    expect(answers).toContain('tuku ke nau ō kinautolu.')
    expect(answers).toContain('fai mo ke ngāue naʻa poʻuli!')
  })

  it('keeps the accepted plural alternatives for things', () => {
    const { prompts } = PluralMarkerPickerCore().props
    const things = prompts.filter(p => p.acceptAlso)
    expect(things.map(p => [p.english, p.answer, ...p.acceptAlso])).toEqual([
      ['the houses', 'ngaahi', 'u'],
      ['a few books', 'u', 'ngaahi'],
      ['the schools', 'ngaahi', 'u'],
    ])
  })

  it('uses the certainty reading of the obligation card', () => {
    const { prompts } = ShouldOrMustPickerCore().props
    const card = prompts.find(p => p.tongan.includes('Sēmisi'))
    expect(card.english).toBe('Sēmisi is certain to be tired.')
    expect(card.answer).toBe('pau')
  })

  it('keeps ʻAna in both languages on the Lesson 24 and 42 cards', () => {
    const conjunctions = KaOrKaePickerCore()
    const time = BeforeAfterPickerCore()
    const pairs = drill => completions(drill).map((sentence, index) =>
      [sentence, drill.props.prompts[index].english])
    expect(pairs(conjunctions)).toContainEqual([
      'Naʻe hiva ʻa Sēmisi kae fanongo ʻa ʻAna.', 'Sēmisi sang while ʻAna listened.',
    ])
    expect(pairs(time)).toContainEqual([
      'Naʻe toki haʻu ʻa Siale ki mui ʻia ʻAna.', 'Siale came after ʻAna.',
    ])
  })

  it('grades the new Lesson 19 reading and keeps the older meaning as a distractor', () => {
    const card = ReadItBackCore().props.prompts.find(p => p.source === 'Ch 19 L51')
    expect(card.tongan).toBe('Naʻe lau ʻe he tamasiʻí ʻa e tohí.')
    expect(card.options.find(o => o.id === card.answer).label).toBe('The boy read the book.')
    expect(card.options.filter(o => o.label === 'The boy read the book.')).toHaveLength(1)
    expect(card.why).toContain('lau')
  })

  it('keeps stress on the marker for a short pronoun and off it for a longer one', () => {
    const cards = PronounParadigmCore()
    const answers = completions(cards)
    const past = Object.fromEntries(cards.props.prompts.flatMap((card, index) =>
      card.tongan.startsWith('Naʻ') ? [[card.answer, answers[index].split(' ')[0]]] : []))
    expect(past).toEqual({
      ku: 'Naʻá', ke: 'Naʻá', ne: 'Naʻá', ta: 'Naʻá', ma: 'Naʻá', mo: 'Naʻá', na: 'Naʻá',
      tau: 'Naʻa', mau: 'Naʻa', mou: 'Naʻa', nau: 'Naʻa',
    })
    expect(answers).toContain('Kuó u kai.')
    expect(completions(VocabClozeCore()).filter(s => s.startsWith('Naʻá ku '))).toHaveLength(4)
    const context = completions(TmByContextPickerCore())
    expect(context).toContain('Naʻá ku ʻalu.')
    expect(context).toContain('Té u ʻalu.')
    expect(context).toContain('Naʻá ne haʻu.')
  })

  it('uses the same stressed connectors in the menu drill and the lesson embed', () => {
    const embedded = completions(TeOrKePickerCore())
    const menu = completions(TmByContextPickerCore())
    expect(embedded).toHaveLength(8)
    expect(menu).toEqual(expect.arrayContaining(embedded))
    expect(embedded.filter(s => s.includes('ʻikai té '))).toHaveLength(3)
    expect(embedded).toContain('Naʻe ʻikai te nau fiefia.')
  })

  it('leaves the focus marker outside the article slot but inside a two-word drill answer', () => {
    expect(F8_1.lanes.map(lane => lane.forms)).toEqual([['he'], ['e']])
    expect(F8_2.chips[2]).toMatchObject({ to: 'ʻa e taló', en: 'focus marker ʻa + article e' })
    const examples = F8_1.scenes.flatMap(scene => scene.cases)
    expect(examples).toHaveLength(5)
    for (const { lane, row, say } of examples) {
      const slot = row.findIndex(tile => tile.slot)
      expect(row[slot].form.text).toBe(F8_1.lanes[lane].forms[0])
      if (lane === 1) expect(row[slot - 1]).toMatchObject({ text: 'ʻa', ring: true })
      const sentence = row.map(tile => (tile.form ?? tile).text).join(' ')
      expect(sentence + (say.endsWith('?') ? '?' : '.')).toBe(say)
    }
    const filled = completions(ArticlePickerCore())
    expect(filled).toContain('Naʻá ke kai ʻa e mā?')
    expect(filled).toContain('Té u ʻalu ki he fale.')
  })

  it('keeps the market and weather spellings in the completed sentences', () => {
    const market = RelativeAiPickerCore()
    expect(completions(market)).toContain('Ko e māketí eni ʻoku faʻa nofo ai ʻa Mele.')
    expect(market.props.prompts.find(p => p.tongan.includes('māketí')).why).toContain('māketí')
    expect(completions(SinceAfterCore())).toContain('talu ʻenau folaú mo ʻene hakó.')
  })
})

function* permutations(ids) {
  if (!ids.length) yield []
  for (const id of ids) {
    for (const tail of permutations(ids.filter(x => x !== id))) yield [id, ...tail]
  }
}

describe('grading whole marked noun groups', () => {
  const model = ['tm', 'v', 'dm', 'doer', 'om', 'obj']
  const reversed = ['tm', 'v', 'om', 'obj', 'dm', 'doer']
  const parts = model.map(id => ({ id }))

  it('accepts just the two complete orders and agrees with every tile colour', () => {
    const accepted = []
    for (const ids of permutations(model)) {
      const { correct, matches, order } = gradeSentence(parts, ids)
      if (correct) accepted.push(ids)
      expect(matches).toEqual(order.map((part, i) => part.id === ids[i]))
      expect(correct).toBe(matches.every(Boolean))
    }
    expect(accepted).toEqual([model, reversed])
  })

  it('identifies one misplaced marker in an otherwise valid object-first order', () => {
    const ids = [...reversed]
    ids[2] = 'd-ha'
    const result = gradeSentence(parts, ids)
    expect(result.correct).toBe(false)
    expect(result.matches).toEqual([true, true, false, true, true, true])
    expect(result.order.map(p => p.id)).toEqual(reversed)
  })

  it('retains an explicit verb alternative without moving the subject', () => {
    const teachers = [{ id: 'tm' }, { id: 'v', accepts: ['d-alu'] }, { id: 'sm' }, { id: 'pl' }, { id: 'noun' }]
    expect(gradeSentence(teachers, ['tm', 'd-alu', 'sm', 'pl', 'noun']).correct).toBe(true)
    expect(gradeSentence(teachers, ['tm', 'sm', 'pl', 'noun', 'd-alu']).correct).toBe(false)
  })
})
