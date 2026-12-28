import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import pack from '../src/data/translate-pack.json'
import allow from '../src/data/translate-allowset.json'
import { approvedExamples } from './translate-examples.mjs'

// Reconstruct only examples already cleared for the public repository.
// Exercise the parser without reading the private log or quoting rejected rows.
const frames = new Set(Object.keys(pack.data.frames))
const { tagged, untagged } = pack.data.few_shot
const published = [...tagged, ...untagged]
function record({ date, label, english, tongan, derived_from: direction, frame }) {
  const [input, output] = direction === 'TO→EN' ? [tongan, english] : [english, tongan]
  return [
    '## ' + date + ' — ' + direction + ' — ' + label,
    '**Input:** ' + input,
    '**Assembled:** ' + output,
    frame ? '- **Frame:** `' + frame + '`' : '',
  ].join('\n')
}
const rows = published.map(record)
const parse = entries => approvedExamples(entries.join('\n'), frames)

describe('translation artifacts', () => {
  it.each([['pack', pack], ['allow-set', allow]])('checks the compiled %s independently of later vocabulary changes', (_, record) => {
    const { content_sha256, ...payload } = record
    expect(createHash('sha256').update(JSON.stringify(payload)).digest('hex')).toBe(content_sha256)
  })
})

describe('published translation examples', () => {
  it('pins the examples before collecting metadata, frame counts or allowed tokens', () => {
    expect(published).toHaveLength(29)
    const more = record({ ...published[0], label: 'Unreviewed submission' })
    expect(parse([more, ...rows, more + '\n✗'])).toEqual(published)
    expect(pack.counts.log_entries_seen).toBe(published.length)
    expect(pack.data.few_shot.rejected).toEqual([])
    expect(allow.generated_from).toEqual(pack.generated_from)
    expect(pack.generated_from['Translation-Log.md'].lines).toBe(published.length)
  })

  it('rejects missing, duplicated and disputed examples', () => {
    expect(() => parse(rows.slice(1))).toThrow(/missing/)
    expect(() => parse([...rows, rows[0]])).toThrow(/Duplicate/)
    expect(() => parse([rows[0] + '\n✗', ...rows.slice(1)])).toThrow(/missing/)
  })

  it.each(['date', 'label', 'english', 'tongan', 'frame', 'derived_from'])(
    'requires review again when the %s changes',
    field => {
      const altered = { ...published[0], [field]: published[1][field] }
      if (field === 'derived_from') altered[field] = published[0][field] === 'TO→EN' ? 'EN→TO' : 'TO→EN'
      if (field === 'frame') altered.frame = null
      expect(altered[field]).not.toBe(published[0][field])
      expect(() => parse([record(altered), ...rows.slice(1)])).toThrow(/missing/)
    },
  )
})
