export default [
  {
    id: 'preposed',
    title: 'Preposed Pronouns',
    description: 'Preposed pronouns, which follow the tense markers (na\u02BBa, \u02BBoku, kuo, te).',
    tables: [
      {
        headers: ['', 'Singular', 'Dual', 'Plural'],
        rows: [
          ['1st excl.', 'ku / ou / u', 'ma', 'mau'],
          ['1st incl.', '\u2013', 'ta', 'tau'],
          ['2nd', 'ke', 'mo', 'mou'],
          ['3rd', 'ne', 'na', 'nau'],
        ],
      },
    ],
    notes: [
      'ku: after na\u02BBa (past)',
      'ou: after \u02BBoku (present)',
      'u: after kuo (perfect), te (future), and words such as ke, pea and ka ne',
    ],
  },
  {
    id: 'postposed',
    title: 'Postposed Pronouns',
    description: 'Emphatic and object forms. Used for emphasis, after prepositions, and as the subject after a Ko e phrase.',
    tables: [
      {
        headers: ['', 'Singular', 'Dual', 'Plural'],
        rows: [
          ['1st excl.', 'au', 'kimaua', 'kimautolu'],
          ['1st incl.', '\u2013', 'kitaua', 'kitautolu'],
          ['2nd', 'koe', 'kimoua', 'kimoutolu'],
          ['3rd', 'ia', 'kinaua', 'kinautolu'],
        ],
      },
    ],
    notes: [],
  },
  {
    id: 'definite',
    title: 'Definite Possessives',
    description: 'Used before nouns to show possession. \u02BBe-class is often for things you control or produce, and ho-class for things that act upon you, shelter you, or define you.',
    tables: [
      {
        label: '\u02BBe-class',
        sublabel: 'actions, thoughts, children, food, tools',
        headers: ['', 'Singular', 'Dual', 'Plural'],
        rows: [
          ['1st excl.', '\u02BBeku', '\u02BBema', '\u02BBemau'],
          ['1st incl.', '\u2013', '\u02BBeta', '\u02BBetau'],
          ['2nd', 'ho\u02BBo', 'ho\u02BBomo', 'ho\u02BBomou'],
          ['3rd', '\u02BBene', '\u02BBena', '\u02BBenau'],
        ],
      },
      {
        label: 'ho-class',
        sublabel: 'body parts, relatives, house, land',
        headers: ['', 'Singular', 'Dual', 'Plural'],
        rows: [
          ['1st excl.', 'hoku', 'homa', 'homau'],
          ['1st incl.', '\u2013', 'hota', 'hotau'],
          ['2nd', 'ho', 'homo', 'homou'],
          ['3rd', 'hono', 'hona', 'honau'],
        ],
      },
    ],
    notes: [],
  },
  {
    id: 'indefinite',
    title: 'Indefinite Possessives',
    description: 'Used with indefinite nouns: "a ... of mine" rather than "my ..."',
    tables: [
      {
        label: '\u02BBe-class',
        headers: ['', 'Singular', 'Plural'],
        rows: [
          ['1st excl.', 'ha\u02BBaku', 'ha\u02BBamau'],
          ['1st incl.', '\u2013', 'ha\u02BBatau'],
          ['2nd', 'ha\u02BBo', 'ha\u02BBamou'],
          ['3rd', 'ha\u02BBane', 'ha\u02BBanau'],
        ],
      },
      {
        label: 'ho-class',
        headers: ['', 'Singular', 'Plural'],
        rows: [
          ['1st excl.', 'haku', 'hamau'],
          ['1st incl.', '\u2013', 'hatau'],
          ['2nd', 'hao', 'hamou'],
          ['3rd', 'hano', 'hanau'],
        ],
      },
    ],
    notes: [
      '\u02BBa hai? whose? (\u02BBe-class, after the noun)',
      '\u02BBo hai? whose? (ho-class, after the noun)',
    ],
  },
  {
    id: 'postposed-poss',
    title: 'Postposed Possessives',
    description: 'Used after the noun to stress the owner ("that book is MINE"), or after a tense marker ("the book is mine")',
    tables: [
      {
        label: '\u02BBe-class',
        sublabel: 'dual: \u02BBataua 1st incl., \u02BBamaua 1st excl., \u02BBamoua 2nd, \u02BBanaua 3rd',
        headers: ['', 'Singular', 'Plural'],
        rows: [
          ['1st excl.', '\u02BBa\u02BBaku', '\u02BBamautolu'],
          ['1st incl.', '\u2013', '\u02BBatautolu'],
          ['2nd', '\u02BBa\u02BBau', '\u02BBamoutolu'],
          ['3rd', '\u02BBa\u02BBana', '\u02BBanautolu'],
        ],
      },
      {
        label: 'ho-class',
        sublabel: 'dual: \u02BBotaua 1st incl., \u02BBomaua 1st excl., \u02BBomoua 2nd, \u02BBonaua 3rd',
        headers: ['', 'Singular', 'Plural'],
        rows: [
          ['1st excl.', '\u02BBo\u02BBoku', '\u02BBomautolu'],
          ['1st incl.', '\u2013', '\u02BBotautolu'],
          ['2nd', '\u02BBo\u02BBou', '\u02BBomoutolu'],
          ['3rd', '\u02BBo\u02BBona', '\u02BBonautolu'],
        ],
      },
    ],
    notes: [],
  },
  {
    id: 'beneficiary',
    title: 'Beneficiary Pronouns',
    description: 'Express "for someone": who the action benefits.',
    tables: [
      {
        label: '\u02BBe-class (ma\u02BBa + pronoun)',
        headers: ['', 'Singular', 'Plural'],
        rows: [
          ['1st excl.', 'ma\u02BBaku', 'ma\u02BBamautolu'],
          ['1st incl.', '\u2013', 'ma\u02BBatautolu'],
          ['2nd', 'ma\u02BBau', 'ma\u02BBamoutolu'],
          ['3rd', 'ma\u02BBana', 'ma\u02BBanautolu'],
        ],
      },
      {
        label: 'ho-class (mo\u02BBo + pronoun)',
        headers: ['', 'Singular', 'Plural'],
        rows: [
          ['1st excl.', 'mo\u02BBoku', 'mo\u02BBomautolu'],
          ['1st incl.', '\u2013', 'mo\u02BBotautolu'],
          ['2nd', 'mo\u02BBou', 'mo\u02BBomoutolu'],
          ['3rd', 'mo\u02BBona', 'mo\u02BBonautolu'],
        ],
      },
    ],
    notes: [],
  },
  {
    id: 'emotional',
    title: 'Emotional Possessives',
    description: 'Express pity, affection, or humility: "my poor ..." or "my dear ...". These are the definite forms, singular and plural; Lesson 52 has the dual and the indefinite forms.',
    tables: [
      {
        headers: ['Person', '\u02BBe-class', 'ho-class'],
        rows: [
          ['1st sing.', 'si\u02BBeku', 'si\u02BBoku'],
          ['2nd sing.', 'si\u02BBo', 'si\u02BBo'],
          ['3rd sing.', 'si\u02BBene', 'si\u02BBono'],
          ['1st excl. pl.', 'si\u02BBemau', 'si\u02BBomau'],
          ['1st incl. pl.', 'si\u02BBetau', 'si\u02BBotau'],
          ['2nd pl.', 'si\u02BBomou', 'si\u02BBomou'],
          ['3rd pl.', 'si\u02BBenau', 'si\u02BBonau'],
        ],
      },
    ],
    notes: [
      'si\u02BBa: emotional indefinite article ("a poor/dear ...")',
      'si\u02BBi: emotional definite article ("the poor/dear ...")',
    ],
  },
  {
    id: 'impersonal',
    title: 'Impersonal Forms',
    description: 'Generic "one" / "oneself" forms used for general statements, or for a humble "I" or "my".',
    tables: [
      {
        headers: ['Type', '\u02BBe-class', 'ho-class'],
        rows: [
          ['Pronoun (preposed / postposed)', 'te / kita', 'te / kita'],
          ['Definite possessive', '\u02BBete', 'hoto'],
          ['Indefinite possessive', 'ha\u02BBate', 'hato'],
          ['Postposed possessive', '\u02BBa\u02BBata', '\u02BBo\u02BBota'],
          ['Beneficiary', 'ma\u02BBata', 'mo\u02BBota'],
        ],
      },
    ],
    notes: [],
  },
]
