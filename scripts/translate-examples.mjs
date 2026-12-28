import { createHash } from 'node:crypto'

// This log is private. Only the examples already published in cac0651
// may feed the prompt, token list, counts or diagnostics. Each digest covers
// the ordered fields of the normalized pair below, including the heading.
// A new or changed example needs explicit review before adding its digest.
const approved = new Set([
  '04d08451bc95e5650dd65196b0a5b311f3fef2cbe887ad74b592bb0c63572a1b',
  '0cbdcf9acab62625e72d53d45717849845658a12f287f0877a646e64a0b30af8',
  '15bdfc55434310209f0df523c3dc1896d3edd630a1ddf488cb5bb6e960615fcc',
  '1704e5c043a16bbb4abfea65ce942180331765f522bab50f3e5eaa25a8d5ffac',
  '198dad9cbf6f99c4f37d812fa02bd5f8f715de2f6d6a1bf0f4302456a51a285d',
  '1e6e83e7581d74caa35aa4b7c2cd7eb63485f54d8d7103d4654e298563ff37dc',
  '24d69cad98905a1cc707ab481acfaced5cb90bea3e53932dab42aef41addbeb1',
  '49242afd749d6d22e9ef039ce093eaaa1614d4a412866af4f695d94047a686f7',
  '539e9357e079884af7bd4b586ea71c366394141ff791fd81d67e2361b61acc91',
  '549d8c2840e324c334906a45e79fab90b7e1af62db6d1fdac465651d29cae1cf',
  '697f82a363dfea9c7e91e712969d49637d3851b2f42d30198cd103c046d4b732',
  '7875fb82f09202d531e383b2aab7b6abfedc4cdb7452cafce53ca2ad0b611044',
  '79fbfab87dcdea2d21f2150214bc7c69cc0e03fa2b84dcc3f31dcdf5473fc203',
  '7c3830fea8fed38be169bae5b27da9d98b8ab019ef963f9ad05ffc38634e7f74',
  '85aa2540f5fcb85714ca9a73c8b8bade8142d51709773abc2df971ffd8b56ff7',
  '861f1ffd9dcd1c1b7773cd15aea5bd078b2b6084ccb19429b2dc492d8b2a45d1',
  '86480cef51f47dec21353e54977f6f2b5cbce40fbf1a6b935000b4c13bc99006',
  '8933e3083cedf7149839105222d716c7a51a1c4c53cc459016ef8b1deac65117',
  '904045ec55c909d33cef1064f7cc3b164448c183d50466df3c5166572ea7563c',
  '93140ebfdfed17345e44a7ddc680f261da38c71addcef4288adfd7a6732ea9de',
  'a985cb388f51898fc13311f3bca38dab8e2ff448f93efeae715733505c2359b7',
  'b09d38581a296d6fb574075d9bfd743247da33dbe8a0486943499efcd82a9138',
  'bc9acb3a20cfc446672b711937cd84d18bc0bc15d8e24de9cac5b8a375235ffa',
  'c0a07a0f36b7c9fde9017f108e9109ba78e15517831b703f61087b60476da130',
  'c14c6cfbcf9b51b4605ebc2f16d0dc8d8c46c312e7837449203f85912b06b22c',
  'cdde33fb0b4ebaacc00de069ff472deb5f9d570cd4adb4c7796e0fcfa1c9be3d',
  'dc6f7f502c5a30d01541e141c7bd27509d104675ee5b17eb8f5f7949d410496c',
  'e173549e04e2190fb301363fe1de54d35544cf985c48b92a1cd13e9e72206f0d',
  'fa854395919235e4add3fb652fdc262bf0b9efa90192e59b705d734cd7a57c0f',
])

export function approvedExamples(src, legalFrames) {
  const lines = src.split('\n')
  const heads = []
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^## (\d{4}-\d{2}-\d{2})\s+—\s+(EN→TO|TO→EN)\s+—\s+(.+)$/)
    if (m) heads.push({ date: m[1], direction: m[2], label: m[3].trim(), start: i })
  }
  if (heads.length === 0) throw new Error('log: zero entries parsed')

  const pairs = new Map()
  for (let h = 0; h < heads.length; h++) {
    const start = heads[h].start
    const end = h + 1 < heads.length ? heads[h + 1].start : lines.length
    const body = lines.slice(start, end)
    const blockText = body.join('\n')

    const inputLine = body.find((l) => /^\*\*Input:\*\*/.test(l))
    const asmLine = body.find((l) => /^\*\*Assembled:\*\*/.test(l))
    if (!inputLine || !asmLine) continue

    const input = inputLine.replace(/^\*\*Input:\*\*\s*/, '').trim()
    const assembled = asmLine.replace(/^\*\*Assembled:\*\*\s*/, '').trim()

    // Step 4.5 self-check must not carry an unresolved citation. An entry that
    // states "No ✗ rows" is declaring the opposite, so strip those phrases
    // before testing for a real ✗ mark.
    const selfCheck = blockText.replace(/\b[Nn]o ✗[^.;\n]*/g, '')
    if (/✗/.test(selfCheck)) continue

    // Normalize the label: strip the historical verification suffixes.
    const label = heads[h].label
      .replace(/^"/, '').replace(/"$/, '')
      .replace(/"\s*\([^)]*verification[^)]*\)\s*$/i, '')
      .replace(/\s*\(T\d[a-z]? verification[^)]*\)\s*$/i, '')
      .trim()

    // Frame: first backticked tag on the Frame bullet, validated against the
    // lint's closed set. A prose-only Frame line yields an untagged pair.
    const frameLine = body.find((l) => /^- \*\*Frame:\*\*/.test(l))
    let frame = null
    if (frameLine) {
      for (const m of frameLine.matchAll(/`([^`]+)`/g)) {
        if (legalFrames.has(m[1])) { frame = m[1]; break }
      }
    }

    const english = heads[h].direction === 'EN→TO' ? input : assembled
    const tonganText = heads[h].direction === 'EN→TO' ? assembled : input

    // Strip markdown italics/quotes off the Tongan sentence.
    // Markdown emphasis is display noise in a prompt; the Tongan is already
    // identified by its position in the pair.
    const tonganClean = tonganText.replace(/\*/g, '').replace(/^"+|"+$/g, '').trim()
    const englishClean = english.replace(/\*/g, '').replace(/^"+|"+$/g, '').replace(/\s+/g, ' ').trim()
    if (!tonganClean || !englishClean) continue

    const pair = {
      date: heads[h].date,
      label,
      english: englishClean,
      tongan: tonganClean,
      frame,
      derived_from: heads[h].direction,
    }
    const id = createHash('sha256').update(JSON.stringify(pair)).digest('hex')
    if (!approved.has(id)) continue
    if (pairs.has(id)) throw new Error('Duplicate approved translation example')
    pairs.set(id, pair)
  }
  if (pairs.size !== approved.size) {
    throw new Error('An approved translation example changed or is missing. Review the sources before rebuilding.')
  }
  return [...pairs.values()]
}
