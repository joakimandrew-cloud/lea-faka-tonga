// Lesson 39's figures, as data. Every Tongan and English string is copied from
// book/Chapter-39.md at origin/main, as the site renders it (straight ' to U+02BB),
// with its stress accents and macrons kept. Note koló and falé, ʻoku nau but ʻokú ne.
// No figure for koʻeni and the days, eni as "now", pehē, kae ʻumaʻā, Words to Learn or
// Exercises: their tables and neighbouring lines already show the point. The mei ai sentence
// has no starting sentence in the book, so 39.1 shows ai and ki ai only.

const face = (text, role, label) => ({ text, role, ...(label ? { label } : {}) })
const BACK = 'refers back'

// R1: the noun after Ko e is the predicate, not the subject, so it is quiet, labelled "noun".
// R6: ai is its own particle tile in every scene. For lea ki ai the group is split: ki joins the
// clause tile and he turns over to ai, which shows ki staying while ai stands in for the noun.
function aiScene(key, noun, plain, dem, clauseA, clauseB, phraseA, phraseB, sayA, enA, sayB, enB, backWord = phraseB) {
  return {
    key,
    tiles: {
      ko: [face('Ko e', 'quiet')],
      noun: [face(noun, 'quiet', 'noun'), face(plain, 'quiet', 'noun')],
      // Item D (Step 11): ia meaning "that" is a pronoun, as in 39.2 (Ch 39 lines 48 and 84).
      dem: [face(dem, dem === 'ia' ? 'pronoun' : 'quiet')],
      clause: [face(clauseA, 'quiet'), face(clauseB, 'quiet')],
      phrase: [face(phraseA, 'quiet'), face(phraseB, 'particle', BACK)],
    },
    before: { say: sayA, en: enA },
    after: { say: sayB, en: enB },
    states: [
      [['clause', 0], ['phrase', 0], ['noun', 0]],
      [['noun', 0], ['clause', 0], ['phrase', 0]],
      [['ko', 0], ['noun', 1], ['dem', 0], ['clause', 1], ['phrase', 0]],
      [['ko', 0], ['noun', 1], ['dem', 0], ['clause', 1], ['phrase', 1]],
    ],
    beats: [
      { kind: 'move', tile: 'noun', to: 1 },
      { kind: 'add', tile: ['ko', 'dem'], to: 2, roll: 'clause' },
      { kind: 'swap', tile: 'phrase', to: 3 },
      { kind: 'en' },
    ],
    alt: [
      `*${sayA}* ${enA} becomes *${sayB}* ${enB}`,
      `A *ko* clause introduces the noun, *${plain}*, and the descriptive clause that follows uses *${backWord}* to refer back to it.`,
    ],
  }
}

/** The book's table, read across: the noun goes up front and ai refers back to it. */
export const F39_1 = {
  id: '39.1',
  kind: 'row',
  types: ['move', 'add', 'swap'],
  title: 'The noun goes first, and *ai* refers back to it',
  // After the table, before the Note on bare ai, ki ai and mei ai.
  after: { section: 'ai-in-relative-clauses', block: b => b.type === 'table' },
  scenes: [
    aiScene('kolo', 'koló', 'kolo', 'eni', 'ʻOku nau nofo', 'ʻoku nau nofo', 'ʻi he', 'aí',
      'ʻOku nau nofo ʻi he koló.', 'They live in the village.', 'Ko e kolo eni ʻoku nau nofo aí.', 'This is the village they live in.'),
    aiScene('fale', 'falé', 'fale', 'eni', 'ʻOkú ne ngāue', 'ʻokú ne ngāue', 'ʻi he', 'aí',
      'ʻOkú ne ngāue ʻi he falé.', 'He works in the house.', 'Ko e fale eni ʻokú ne ngāue aí.', 'This is the house he works in.'),
    aiScene('tamasii', 'tamasiʻí', 'tamasiʻi', 'ia', 'Naʻá ku lea ki', 'naʻá ku lea ki', 'he', 'aí',
      'Naʻá ku lea ki he tamasiʻí.', 'I spoke to the boy.', 'Ko e tamasiʻi ia naʻá ku lea ki aí.', 'That is the boy I spoke to.', 'ki aí'),
  ],
}

// R7: near or far is distance, so the ring sits on the person alone and no group frame is drawn.
// R8: the question word Ko e hā is `question`.
function pointCase(lane, first, form, role, label, rest, say, en, who, firstRole = 'quiet') {
  return {
    lane, say, en,
    ...(who == null ? {} : { ringPerson: who }),
    group: [],
    row: [
      face(first, firstRole),
      { slot: true, form: face(form, role, label), label },
      ...(rest ? [face(rest, 'quiet')] : []),
    ],
  }
}

/** The table's four columns, as a choice: who the word is tied to. */
export const F39_2 = {
  id: '39.2',
  kind: 'fork',
  types: ['fork'],
  title: 'Who does the word refer to?',
  after: { section: 'all-the-pointing-words-in-one-place', block: b => b.type === 'table' },
  people: ['speaker', 'listener'],
  lanes: [
    { label: 'Near me', forms: ['ni', 'eni'] },
    { label: 'Near you', forms: ['na', 'ena'] },
    { label: 'Pointing', forms: ['ē'] },
    { label: 'Mentioned', forms: ['ia'] },
  ],
  scenes: [
    {
      key: 'near',
      cases: [
        pointCase(0, 'ʻI he falé', 'ni', 'quiet', 'enclitic', 'ʻoku mau lotu ai', 'ʻI he falé ni ʻoku mau lotu ai.', 'In this house we pray.', 0),
        pointCase(1, 'Ko hoʻo kató', 'ena', 'quiet', 'demonstrative', 'ʻi he lokí', 'Ko hoʻo kató ena ʻi he lokí.', 'There (near you) is your basket in the room.', 1),
      ],
    },
    {
      key: 'neither',
      cases: [
        pointCase(2, 'Ko e hā', 'ē', 'pronoun', 'pronoun', null, 'Ko e hā ē?', 'What is that? (pointing)', null, 'question'),
        pointCase(3, 'Ko', 'ia', 'pronoun', 'pronoun', 'pē', 'Ko ia pē.', 'That is all.', null),
      ],
    },
  ],
  alt: [
    'Near me: *ni*, *eni*. *ʻI he falé ni ʻoku mau lotu ai.* In this house we pray.',
    'Near you: *na*, *ena*. *Ko hoʻo kató ena ʻi he lokí.* There (near you) is your basket in the room.',
    'Pointing: *ē*, not tied to a particular person. *Ko e hā ē?* What is that? (pointing)',
    'Mentioned: *ia*, detached from both speaker and listener. *Ko ia pē.* That is all.',
  ],
}

// The book's whole sentence and whole English: Fork rows wrap.
function evenCase(lane, form, next, nextRole, rest, say, en) {
  return {
    lane, say, en,
    row: [
      { slot: true, form: face(form, 'quiet') },
      { ...face(next, nextRole), ring: true },
      face(rest, 'quiet'),
    ],
  }
}

/** The book's one rule for the form: what comes right after it. */
export const F39_3 = {
  id: '39.3',
  kind: 'fork',
  types: ['fork'],
  title: '*Naʻa mo* or *naʻa mo e*? Look at the next word',
  after: { section: 'two-additional-expressions', block: b => b.type === 'p' && b.text.startsWith('The expression') },
  lanes: [
    { label: 'Before a pronoun or name', forms: ['naʻa mo'] },
    { label: 'Before a common noun with an article', forms: ['naʻa mo e'] },
  ],
  scenes: [
    {
      key: 'ia',
      cases: [
        evenCase(0, 'Naʻa mo', 'ia,', 'pronoun', 'he ʻikai té ne lava', 'Naʻa mo ia, he ʻikai té ne lava.', 'Even he cannot.'),
        evenCase(1, 'Naʻa mo e', 'ʻahó ni', 'quiet', 'ʻoku kei puke pē ʻa Tēvitá', 'Naʻa mo e ʻahó ni ʻoku kei puke pē ʻa Tēvitá.', 'Even today Tēvita is still sick.'),
      ],
    },
    {
      key: 'mele',
      cases: [
        evenCase(0, 'Naʻa mo', 'Mele,', 'quiet', 'naʻe ʻikai fie haʻu', 'Naʻa mo Mele, naʻe ʻikai fie haʻu.', 'Even Mele did not want to come.'),
      ],
    },
  ],
  alt: [
    'Before a pronoun or name: *naʻa mo*. *Naʻa mo ia, he ʻikai té ne lava.* Even he cannot. *Naʻa mo Mele, naʻe ʻikai fie haʻu.* Even Mele did not want to come.',
    'Before a common noun with an article: *naʻa mo e*. *Naʻa mo e ʻahó ni ʻoku kei puke pē ʻa Tēvitá.* Even today Tēvita is still sick.',
  ],
}

/** The opening row in the hero: a still. */
export const OPENING = {
  // Three tiles: the hero's still row does not wrap, and five ran off a phone. The blank label
  // keeps the particle's default ("direction") off ai; "back-reference" is wider than its tile.
  row: [face('Ko e kolo ia', 'quiet'), face('naʻá ku nofo', 'quiet'), face('aí', 'particle', ' ')],
  say: 'Ko e kolo ia naʻá ku nofo aí.',
  en: 'That is the village I lived in.',
}

/** Recall cards, by key rule: book sentences only. */
export const RECALL = [
  { to: 'Ko e tamasiʻi ia naʻá ku lea ki aí.', en: 'That is the boy I spoke to.' },
  { to: 'ʻI he falé ni ʻoku mau lotu ai.', en: 'In this house we pray.' },
  { to: 'Naʻa mo Mele, naʻe ʻikai fie haʻu.', en: 'Even Mele did not want to come.' },
]

export const FIGURES = [F39_1, F39_2, F39_3]
