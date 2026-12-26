import { describe, it, expect } from 'vitest'
import { expandAddMoreGroup, extensionPrompt } from './terminal-picker-utils'

describe('terminal-picker-utils: expandAddMoreGroup', () => {
  it('splits an "Add more" group into a Finish tab then one tab per extension, in input order', () => {
    const groups = [{
      label: 'Add more',
      items: [
        { type: 'terminator', id: 'FINISH_STATEMENT', display: '.', hint: 'finish' },
        { type: 'extension', id: 'verb', display: '+ Verb', hint: '' },
        { type: 'extension', id: 'time_word', display: '+ Time', hint: 'when' },
      ],
    }]
    const out = expandAddMoreGroup(groups)
    expect(out.map(g => g.label)).toEqual(['Finish', 'Verb', 'Time'])
    expect(out[0].items[0].type).toBe('terminator')
    expect(out[1].items[0]).toMatchObject({ type: 'extension', id: 'verb' })
    expect(out[2].items[0]).toMatchObject({ type: 'extension', id: 'time_word' })
  })

  it('omits the Finish tab when an Add-more group has no terminators (branching mode)', () => {
    const groups = [{
      label: 'Add more',
      items: [
        { type: 'extension', id: 'verb', display: '+ Verb', hint: '' },
        { type: 'extension', id: 'preposed_modifier', display: '+ Preposed Modifier', hint: '' },
      ],
    }]
    const out = expandAddMoreGroup(groups)
    expect(out.map(g => g.label)).toEqual(['Verb', 'Preposed Modifier'])
    expect(out.find(g => g.label === 'Finish')).toBeUndefined()
  })

  it('passes plain word / Finish / Done groups through unchanged', () => {
    const groups = [
      { label: 'Verb', items: [{ type: 'word', display: 'kai', hint: 'eat' }] },
      { label: 'Done', items: [{ type: 'finish_frame', display: 'done with this part', hint: '' }] },
    ]
    expect(expandAddMoreGroup(groups)).toEqual(groups)
  })

  it('does not repeat "add" when the extension label already begins with it', () => {
    const [tab] = expandAddMoreGroup([{
      label: 'Add more',
      items: [{ type: 'extension', id: 'subject', display: '+ Add subject (I, you, ʻa Mele...)', hint: '' }],
    }])
    expect(tab.items[0].display).toBe('add subject (I, you, ʻa Mele...)')
  })

  it('keeps "Say …" labels as they are and puts "add" before a bare label', () => {
    const out = expandAddMoreGroup([{
      label: 'Add more',
      items: [
        { type: 'extension', id: 'n', display: '+ Say how many (they are three...)', hint: '' },
        { type: 'extension', id: 'v', display: '+ Verb', hint: '' },
      ],
    }])
    expect(out.map(g => g.items[0].display)).toEqual(['say how many (they are three...)', 'add verb'])
  })
})

describe('terminal-picker-utils: extensionPrompt', () => {
  it.each([
    ['Add verb or adjective', 'Add a verb or adjective, or finish'],
    ['Add adjective (big, new, bad...)', 'Add an adjective, or finish'],
    ['Add time word (when)', 'Add a time word, or finish'],
    ['Add another modifier', 'Add another modifier, or finish'],
    ['Add a count (ʻe ono = six...)', 'Add a count, or finish'],
    ['Add fie (want to...)', 'Add fie, or finish'],
    ['Add ai pē (as always)', 'Add ai pē, or finish'],
  ])('%s', (label, expected) => {
    expect(extensionPrompt(label)).toBe(expected)
  })

  it('returns null for labels that are not an "Add" instruction', () => {
    expect(extensionPrompt('ʻikai (not)')).toBeNull()
    expect(extensionPrompt('Pick noun')).toBeNull()
  })
})
