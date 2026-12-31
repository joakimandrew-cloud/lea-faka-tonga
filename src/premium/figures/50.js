// Lesson 50's figures, as data. Every Tongan and English string is copied from
// book/Chapter-50.md in the local course, as the site renders it (straight ' to U+02BB),
// with its stress accents, macrons and the book's protraction dashes kept. The book's
// tables already show base and reduplicated forms side by side, so they get no figure;
// the one picture is the repeated verb, a change inside a sentence.

const face = (text, role, label) => ({ text, role, ...(label ? { label } : {}) })

/** The pattern line: repeat the verb with no intervening word, optionally lengthen its stressed vowel. */
export const F50_1 = {
  id: '50.1',
  kind: 'row',
  types: ['add', 'swap'],
  title: 'Repeat the verb, with no word between',
  after: { section: 'vowel-lengthening-for-emphasis-in-repeated-verbs', block: b => b.type === 'p' && b.text.startsWith('The pattern is') },
  scenes: [
    {
      key: 'kumi',
      tiles: {
        tense: [face('Naʻa', 'tense')],
        pron: [face('nau', 'pronoun')],
        verb: [face('kumi', 'verb'), face('kūmi', 'verb')],
        verb2: [face('kumi', 'verb'), face('kūmi', 'verb')],
        rest: [face('ʻo ʻosi ʻa Tongá ni', 'quiet')],
      },
      before: null,
      after: { say: 'Naʻa nau kūmi kūmi ʻo ʻosi ʻa Tongá ni.', en: 'They searched and searched and searched all over Tonga.' },
      states: [
        [['tense', 0], ['pron', 0], ['verb', 0], ['rest', 0]],
        [['tense', 0], ['pron', 0], ['verb', 0], ['verb2', 0], ['rest', 0]],
        [['tense', 0], ['pron', 0], ['verb', 1], ['verb2', 1], ['rest', 0]],
      ],
      beats: [
        { kind: 'add', tile: 'verb2', to: 1 },
        { kind: 'swap', tile: ['verb', 'verb2'], to: 2 },
        { kind: 'en' },
      ],
      alt: [
        '*Naʻa nau kūmi kūmi ʻo ʻosi ʻa Tongá ni.* They searched and searched and searched all over Tonga.',
        'The original verb *kumi* (to search) has its penultimate vowel *u* lengthened to *ū* when repeated: *kūmi kūmi*. The repetition signals that the search went on for a long time. The long vowel adds emphasis.',
      ],
    },
    {
      key: 'kai',
      tiles: {
        tense: [face('Naʻe', 'tense')],
        verb: [face('kai', 'verb'), face('kāi', 'verb')],
        verb2: [face('kai', 'verb'), face('kāi', 'verb')],
        rest: [face('pea mākona, pea toe tangi', 'quiet')],
      },
      before: null,
      after: { say: 'Naʻe kāi kāi pea mākona, pea toe tangi.', en: 'He ate and ate until he was full, then started crying again.' },
      states: [
        [['tense', 0], ['verb', 0], ['rest', 0]],
        [['tense', 0], ['verb', 0], ['verb2', 0], ['rest', 0]],
        [['tense', 0], ['verb', 1], ['verb2', 1], ['rest', 0]],
      ],
      beats: [
        { kind: 'add', tile: 'verb2', to: 1 },
        { kind: 'swap', tile: ['verb', 'verb2'], to: 2 },
        { kind: 'en' },
      ],
      alt: [
        '*Naʻe kāi kāi pea mākona, pea toe tangi.* He ate and ate until he was full, then started crying again.',
        'Here *kai* (to eat) becomes *kāi kāi*. The words *pea mākona* tell us the result of all that eating. He was full.',
      ],
    },
  ],
}

/** The opening row in the hero: a still, with labels. */
export const OPENING = {
  row: [face('ʻOku', 'tense'), face('luoluo', 'verb', 'adjective'), face('ʻa', 'focus'), face('e halá', 'noun')],
  say: 'ʻOku luoluo ʻa e halá.',
  en: 'The road is full of holes.',
}

/** Recall cards, by key rule: book sentences only. */
export const RECALL = [
  { to: 'ʻoku lahilahi pē', en: 'it is just moderately big' },
  { to: 'ʻOku ʻuliʻuli ʻa e langí.', en: 'The sky is black.' },
  { to: 'ʻOku fakapotopoto ʻa e faiakó.', en: 'The teacher is wise.' },
]

export const FIGURES = [F50_1]
