// Per-route titles and descriptions: the single source of truth shared by the
// client-side chrome (src/components/RouteChrome.jsx) and the build-time
// prerenderer (scripts/prerender.mjs).
//
// Plain JS on purpose. No JSX, no React, no data imports, so `node` can import
// this file directly during the build. The two lookup tables it needs (lesson
// titles and summaries, drill titles) are passed in by the caller, which keeps
// this module free of anything Vite would have to transform.
//
// Nothing here changes visible page copy. These strings are the <title>, the
// meta description, and the social card only.

export const SITE_NAME = 'Lea Faka-Tonga'
export const SITE_URL = 'https://leafakatonga.org'
export const OG_IMAGE = `${SITE_URL}/social/lea-faka-tonga-2026-10-04.png`
export const OG_IMAGE_ALT = 'Learn Tongan with Lea Faka-Tonga, beside the red course book, at leafakatonga.org.'
export const SUPPORT_URL = 'https://buymeacoffee.com/leafakatonga'

export const DEFAULT_DESCRIPTION =
  'Lea Faka-Tonga is a 52-lesson Tongan course in your web browser, with practice drills, quizzes and vocabulary cards. All lessons are open during the free preview, and the book remains free as a PDF or EPUB.'

// Trim to a word boundary so a description never ends mid-word.
export function clamp(text, max) {
  const plain = String(text || '').replace(/\s+/g, ' ').trim()
  if (plain.length <= max) return plain
  const cut = plain.slice(0, max)
  const space = cut.lastIndexOf(' ')
  return `${(space > 40 ? cut.slice(0, space) : cut).replace(/[,;:.]$/, '')}…`
}

// Static routes. Hidden routes (/hero-lab, /scrub, /hero-scrub, /r/:slug) are
// absent from this map on purpose: they are never prerendered, never listed in
// the sitemap, and robots.txt disallows them.
import { information } from '../premium/lib/information.js'

export const STATIC_META = {
  ...Object.fromEntries(Object.entries(information).map(([path, { title, description }]) =>
    [path, { title: title + ' | ' + SITE_NAME, description }])),
  '/': {
    // The name with the domain beside it, because other products carry the
    // name and none can carry the domain (ruled 2026-10-10, DECISIONS.md,
    // Design / site). The fallback <title> in index.html matches this.
    title: `${SITE_NAME} (leafakatonga.org): Learn Tongan, 52 Lessons`,
    description: DEFAULT_DESCRIPTION,
  },
  '/lessons': {
    title: `All 52 Tongan Lessons | Learn Tongan`,
    description:
      'The complete Tongan course in order: 52 lessons from the basic sentence to advanced grammar, each with worked examples, vocabulary and practice. Open during the free preview.',
  },
  '/quizzes': {
    title: `Tongan Quizzes, One for Every Lesson | ${SITE_NAME}`,
    description:
      'Fifty-two ten-question Tongan quizzes, one per lesson. Every wrong answer explains the rule instead of just marking you down.',
  },
  '/drills': {
    title: `Tongan Grammar Drills, Free Online Practice | ${SITE_NAME}`,
    description:
      'Eighteen tap-only Tongan practice drills for patterns you use in every sentence: tense markers, pronouns, possessives, articles, prepositions, question words, and more, plus three word games. Each card names the lesson that teaches it.',
  },
  '/games': {
    title: `Tongan Word Games, Free Online Practice | ${SITE_NAME}`,
    description: 'Short games over the Tongan course words and the book’s own sentences. Pick a game and play a round.',
  },
  '/games/word-balloons': {
    title: `Word Balloons: A Tongan Vocabulary Game | ${SITE_NAME}`,
    description: 'Tap the meaning before the word gets away. A free game over the Tongan course words, played in your browser.',
  },
  '/games/sentence-tiles': {
    title: `Sentence Tiles: Put Tongan Sentences in Order | ${SITE_NAME}`,
    description: 'Put the words of a sentence from the Tongan course book in order, lesson by lesson from Lesson 1. A free game, played in your browser.',
  },
  '/games/sentence-lock': {
    title: `Sentence Lock: Build Tongan Sentences Word by Word | ${SITE_NAME}`,
    description: 'Turn each dial to the right Tongan word and lock it in, like a bike lock. A free game over sentences from the course, played in your browser.',
  },
  '/dictionary': {
    title: `Tongan Dictionary | Search in Tongan or English`,
    description:
      'Look up a Tongan word to find its English meaning, or start with an English word to find its Tongan equivalent. You can also browse by letter.',
  },
  // The English A to Z (plan 2026-12-12-english-answer-pages, option A).
  '/dictionary/english': {
    title: `English to Tongan Dictionary, A to Z | ${SITE_NAME}`,
    description: 'Every English word and phrase in the Lea Faka-Tonga dictionary, from A to Z. Each opens a page listing the Tongan words with that meaning.',
  },
  '/word-lists': {
    title: `Tongan Word Lists: Parts of the Body | ${SITE_NAME}`,
    description: 'Everyday Tongan words the lessons do not teach, grouped by theme, starting with the parts of the body. Each word is checked against two published sources.',
  },
  '/help': {
    title: `Help and Free Downloads | ${SITE_NAME}`,
    description: 'Download the free Tongan course, report a mistake or find help with lessons and practice.',
  },
  '/drill/tense-swap': {
    title: `Practise Tongan Tense Markers | ${SITE_NAME}`,
    description: 'Practise choosing a tense marker using examples from the course.',
  },
  '/cards': {
    title: `Tongan Vocabulary Flash Cards | ${SITE_NAME}`,
    description:
      'Flip cards for every Tongan word taught in the course. Filter by lesson tier and category, and flip Tongan to English or English to Tongan.',
  },
  '/charts': {
    title: `Tongan Grammar Charts | ${SITE_NAME}`,
    description:
      'Tongan pronoun and possessive charts: preposed and postposed pronouns, definite, indefinite, beneficiary, emotional and impersonal forms.',
  },
  // The hub for the standalone topic pages below. /topics rather than /grammar,
  // because the alphabet and the greetings are not grammar.
  '/topics': {
    title: `Tongan Topics: One Question Answered Each | ${SITE_NAME}`,
    description:
      'Seven pages that each answer one common question about Tongan in full, outside the lesson order: the alphabet, greetings, tense markers, word order, the negative, possessives, and the ko pattern.',
  },
  // Standalone topic pages. Content lives in src/seo/pages/<name>.js and is
  // rendered both by the React route and by the prerenderer.
  '/alphabet': {
    title: `Tongan Alphabet | How to Pronounce All 17 Letters`,
    description:
      'Learn the sounds of all 17 Tongan letters, including the fakauʻa. See how a macron changes a vowel and where to put the stress in a word.',
  },
  '/greetings': {
    title: `Mālō e lelei in Tongan | Meaning and How to Reply`,
    description:
      'Learn how to say hello in Tongan, what Mālō e lelei means word for word and how to reply. Practise a conversation from hello to goodbye.',
  },
  '/grammar/tense-markers': {
    title: `Tongan Tense Markers Explained: naʻa, ʻoku, kuo, te | Learn Tongan`,
    description:
      'Tongan marks tense with one word in front of the verb, and the verb does not change form to show tense. The four markers, when naʻa becomes naʻe and te becomes ʻe, and how the negative works.',
  },
  '/grammar/word-order': {
    title: `Tongan Word Order: The Verb Comes First | Learn Tongan`,
    description:
      'In the pattern Tongan starts from, the tense marker and the verb come first and the subject follows. Where a pronoun goes instead, why a name takes ʻa, when the doer takes ʻe, and why either noun can come first.',
  },
  '/grammar/negation': {
    title: `How to Say "Not" in Tongan: ʻikai te and ʻikai ke | Learn Tongan`,
    description:
      'Tongan negates a sentence with ʻikai between the tense marker and what follows, linked by te before a pronoun and ke before a verb. The tense markers that change shape, negating a ko sentence, and the taʻe- prefix.',
  },
  '/grammar/possessives': {
    title: `Tongan Possessives: ʻeku or hoku, and Why There Are Two | Learn Tongan`,
    description:
      'Tongan has two sets of possessives, chosen by your relationship to the thing rather than by the thing itself. The ʻe-class and ho-class words, the doer and receiver principle behind them, ʻa and ʻo, and how to ask whose.',
  },
  '/grammar/ko-sentences': {
    title: `The Tongan ko Pattern: Saying What Something Is | Learn Tongan`,
    description:
      'Ko e hele ʻeni means "this is a knife", a Tongan sentence with no verb and no tense marker. The ko pattern for identifying things and people, its four question words, its negative, and fronting for emphasis.',
  },
  // Four questions people ask before they start, answered on one page.
  // It is a DOCS page like the seven above but is not one of the topic
  // pages: it is linked from /topics and the homepage pathway instead of
  // sitting in src/lib/topic-pages.js.
  '/questions': {
    title: `Is Tongan Hard to Learn? | Where to Start for Free`,
    description:
      'Find out what makes Tongan challenging for beginners, where to practise speaking and how to start the free 52-lesson course.',
  },
  '/quiz': {
    title: `How Much Tongan Do You Already Know? | ${SITE_NAME}`,
    description:
      'A short Tongan comprehension check. Read a few real sentences and find out how much you already understand before lesson one.',
  },
  '/sentence-builder': {
    title: `Tongan Sentence Builder, Word by Word | ${SITE_NAME}`,
    description:
      'Build a Tongan sentence one word at a time. Pick a sentence type, choose each next word from what the grammar actually allows, then read the translation back.',
  },
  '/terminal-build': {
    title: `Tongan Sentence Sandbox | ${SITE_NAME}`,
    description:
      'An open Tongan sentence sandbox with every structure unlocked. Pick each word from what the grammar allows and watch the sentence assemble.',
  },
  '/tense-swap': {
    title: `Tongan Tense Markers: Past, Present, Perfect, Future | ${SITE_NAME}`,
    description:
      'Tongan marks tense with a particle in front of the verb, and the verb itself stays put. Swap the marker and watch the meaning change.',
  },
  '/first-word': {
    title: `Tongan Sentence Types from the First Word | ${SITE_NAME}`,
    description:
      'The opening word of a Tongan sentence already tells you what kind of sentence it is: statement, command, negation, or an equation. Practice calling it.',
  },
  '/possessive-sort': {
    title: `Tongan Possessives: ʻeku or hoku | ${SITE_NAME}`,
    description:
      'Tongan has two possessive classes. Practice choosing the a-class or o-class form of "my", one noun at a time, until the rule feels obvious.',
  },
  '/adjective-flip': {
    title: `Tongan Adjective Order | ${SITE_NAME}`,
    description:
      'Most Tongan adjectives follow the noun, and a short list of them comes first. Practice placing each one on the right side.',
  },
  '/skeleton-filler': {
    title: `Build a Tongan Sentence: Marker, Pronoun, Verb | ${SITE_NAME}`,
    description:
      'Every Tongan sentence starts with a tense marker, then the pronoun, then the verb. Practice putting the three in order.',
  },
  '/clusivity': {
    title: `The Four Tongan Words for "We" | ${SITE_NAME}`,
    description:
      'Tongan splits "we" four ways, by whether the listener is included and whether the group is two people or more. Practice picking the right one.',
  },
  '/faka-sort': {
    title: `The Tongan Prefix faka-, Sorted by Job | ${SITE_NAME}`,
    description:
      'One Tongan prefix, four jobs: manner, cause, every-X, and one-particular. Read the word and sort it by what faka- is doing.',
  },
  '/cleft-builder': {
    title: `Tongan Cleft Sentences with Ko | ${SITE_NAME}`,
    description:
      'Front the doer with Ko to say "it was Sione who ate it", and watch the rest of the Tongan sentence rearrange around it.',
  },
  '/accent-placement': {
    title: `The Tongan Definitive Accent | ${SITE_NAME}`,
    description:
      'The definitive accent lands on the last word of a definite noun phrase. Practice finding the word that carries it.',
  },
  '/verbal-noun': {
    title: `Tongan Verbal Nouns | ${SITE_NAME}`,
    description:
      'Turn a Tongan verb into a verbal noun and give it the possessive it needs. Practice the conversion sentence by sentence.',
  },
  // '/community' is deliberately absent. The route itself is not committed yet:
  // it lives in the working tree of the paused 2026-07-24 plan and is held at
  // that plan's own publish gate. Prerendering it here would put the page live,
  // in the sitemap, with no React route behind it. Add this entry back on the
  // same commit that ships the route.
  '/report': {
    title: `Report a Mistake in the Tongan Course | ${SITE_NAME}`,
    description:
      'Found something off in the Tongan? Tell us what is wrong and make the course more accurate for the next family.',
  },
  '/keepers': {
    title: `Keepers, the People Keeping This Free | ${SITE_NAME}`,
    description:
      'The people whose support keeps the Tongan course free to read. The book is free and stays free.',
  },
  // The membership page (conversion redesign, 29 September 2026). It stays
  // noindex and out of the sitemap; see NO_INDEX in scripts/prerender.mjs.
  '/support': {
    title: `Lifetime membership, US$35 | ${SITE_NAME}`,
    description:
      'All 52 Tongan lessons are open during the free preview. Lifetime membership is US$35 now and US$99 once the website has audio on every Tongan example, including sentences and exercises.',
  },
}

// Per-lesson <title> overrides, kept for search wording (traffic report 2026-11, row 7).
export const LESSON_TITLES = {
  14: 'Greetings, Thanks and How Old Are You in Tongan | Lesson 14',
  20: 'Tongan Numbers 1 to 10, Counting and Telling Time | Lesson 20',
}

export function lessonTitle(num, chapterTitle) {
  if (LESSON_TITLES[num]) return LESSON_TITLES[num]
  return chapterTitle ? `Lesson ${num}: ${chapterTitle} | Learn Tongan` : `Lesson ${num} | Learn Tongan`
}

export function lessonDescription(num, chapterTitle, summary) {
  const lead = `Lesson ${num} of the free Tongan course.`
  if (summary) return `${lead} ${clamp(summary, 118)}`
  if (chapterTitle) return `${lead} ${chapterTitle}, explained with examples, vocabulary, and practice built into the page.`
  return lead
}

export function quizTitle(num, chapterTitle) {
  return chapterTitle
    ? `Lesson ${num} Quiz: ${chapterTitle} | Learn Tongan`
    : `Lesson ${num} Quiz | Learn Tongan`
}

export function quizDescription(num, chapterTitle) {
  const on = chapterTitle ? `, ${chapterTitle}` : ''
  return `Ten questions on lesson ${num} of the free Tongan course${on}. Every wrong answer explains the rule instead of just marking you down.`
}

export function drillTitle(catalogTitle) {
  return catalogTitle ? `${catalogTitle} | Tongan Practice Drill` : `Tongan Practice Drill | ${SITE_NAME}`
}

export function drillDescription(catalogTitle, blurb) {
  if (blurb) return clamp(`${blurb} A free tap-only drill from the 52-lesson Tongan course.`, 200)
  if (catalogTitle) return clamp(`${catalogTitle}. A free tap-only drill from the 52-lesson Tongan course.`, 200)
  return DEFAULT_DESCRIPTION
}

// ---------------------------------------------------------------------------
// The dictionary's word pages (/dictionary/<slug>) and English pages
// (/dictionary/english/<slug>), plan 2026-11-18-dictionary-search-and-word-pages.
//
// One function, dictionaryPageMeta(page), used by the React pages and by the
// prerenderer. `page` is a page object from buildDictionaryIndex() in
// src/premium/lib/dictionary-pages.js. Every string below is built from the
// page's own fields (the word as displayed, the meaning and part of speech as
// the data has them, the lesson title); nothing is written about a word here.

export const DICTIONARY_PAGE_PATH = /^\/dictionary\/(?:english\/)?[a-z0-9-]+$/
export const DICTIONARY_TITLE_MAX = 60
const DICTIONARY_TITLE_TAIL = ' | Tongan Dictionary'

// Title test (plan 2026-12-11-search-console-opportunities, row 2): half the
// Tongan word pages carry the short title "<word> meaning | Tongan Dictionary"
// and half keep the meaning in it, so the two can be read side by side over the
// same weeks. The half is fixed by the page's address alone (bit 16 of the
// FNV-1a hash of the slug; 1 = short), so every build and every reading puts a
// page in the same half. Bit 0 is not used: it follows only how many letters of
// the slug have odd character codes, which splits the pages unevenly.
export function dictionaryTitleArm(page) {
  let hash = 0x811c9dc5
  for (const ch of String(page.slug || '')) {
    hash ^= ch.codePointAt(0)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return (hash >>> 16) & 1 ? 'short' : 'meaning'
}

// The word with its marks and the word "meaning"; the meaning itself when the
// whole title still fits in about 60 characters and the page is in the
// "meaning" half of the title test.
export function dictionaryWordTitle(page) {
  const word = page.words.join(', ')
  if (page.words.length === 1 && dictionaryTitleArm(page) === 'meaning') {
    const meanings = [...new Set(page.entries.map(entry => entry.english))].join('; ')
    const full = `${word} meaning: ${meanings}${DICTIONARY_TITLE_TAIL}`
    if (meanings && full.length <= DICTIONARY_TITLE_MAX) return full
  }
  return `${word} meaning${DICTIONARY_TITLE_TAIL}`
}

function dictionaryEntryPlace(entry) {
  // A word only a workbook or a quiz prints says so.
  if (entry.lesson && entry.foundIn) return `Used in the ${entry.foundIn} for ${entry.lesson.label}.`
  if (entry.lesson) return `${entry.kind === 'course-word' ? 'Used in' : 'Taught in'} ${entry.lesson.label}.`
  if (entry.wordList) return `${entry.wordList.note}.`
  if (entry.added) return `${entry.added.note}.`
  return 'In the course word list, not tied to one lesson.'
}

export function dictionaryWordDescription(page) {
  if (page.entries.length === 1) {
    const [entry] = page.entries
    const parts = [`${entry.display} in Tongan: ${entry.english}.`]
    if (entry.partOfSpeech) parts.push(`Part of speech: ${entry.partOfSpeech}.`)
    if (entry.register) parts.push(`Label: ${entry.register}.`)
    parts.push(dictionaryEntryPlace(entry))
    return clamp(parts.join(' '), 220)
  }
  const list = page.entries.map(entry => `${entry.display}: ${entry.english}`).join('; ')
  if (page.words.length > 1 && page.entries.some(entry => entry.added)) {
    // A new noun can share the address of a bound form such as -ʻanga.
    return clamp(`Tongan dictionary, ${page.entries.length} entries. ${list}.`, 220)
  }
  return clamp(`Tongan words typed “${page.typed}”, ${page.entries.length} entries. ${list}.`, 220)
}

// English lookups only. The Tongan word title experiment is independent.
const englishSnippets = new Map([
  ['hi', {
    title: 'How to Say Hi in Tongan and Reply to a Greeting',
    description: 'Learn the everyday Tongan greeting Mālō e lelei! and see how to answer when someone greets you first.',
  }],
  ['hello', {
    title: 'How to Say Hello in Tongan | Everyday and Formal Greetings',
    description: 'Compare the everyday Tongan hello with greetings for a visitor, someone at work and more formal occasions.',
  }],
  ['bye', {
    title: 'How to Say Bye in Tongan | Who Is Leaving and Who Is Staying?',
    description: 'Which Tongan goodbye should you use? See what to say to the person leaving and what to say to the person staying.',
  }],
  ['family', {
    title: 'Family in Tongan | fāmili',
    description: 'The Tongan word for family is fāmili. See the spelling with its long vowel and open the dictionary entry for the noun.',
  }],
])

export function dictionaryEnglishTitle(page) {
  const snippet = englishSnippets.get(page.slug)
  if (snippet) return snippet.title
  return `How to say ${page.headword} in Tongan | ${SITE_NAME}`
}

export function dictionaryEnglishDescription(page) {
  const snippet = englishSnippets.get(page.slug)
  if (snippet) return snippet.description
  // A page with an answer block (plan 2026-12-12-english-answer-pages) gives
  // the phrases themselves, each with its English.
  if (page.answer) {
    const said = page.answer.phrases.map(phrase => `${phrase.display} ${phrase.english}`).join(' ')
    const reply = page.answer.reply ? ` The reply: ${page.answer.reply.display} ${page.answer.reply.english}` : ''
    return clamp(`How to say “${page.headword}” in Tongan: ${said}${reply}`, 220)
  }
  const words = [...new Set(page.entries.map(entry => entry.display))]
  const shown = words.slice(0, 5).join(', ')
  const more = words.length > 5 ? `, and ${words.length - 5} more` : ''
  if (page.entries.some(entry => entry.added)) {
    return clamp(`How to say “${page.headword}” in Tongan: ${shown}${more}. Each word shows its meaning and part of speech.`, 220)
  }
  return clamp(`How to say “${page.headword}” in Tongan: ${shown}${more}. Each word shows its full meaning, its part of speech and the lesson that teaches it.`, 220)
}

export function dictionaryPageMeta(page) {
  return page.kind === 'english'
    ? { title: dictionaryEnglishTitle(page), description: dictionaryEnglishDescription(page) }
    : { title: dictionaryWordTitle(page), description: dictionaryWordDescription(page) }
}

// Normalise a pathname the way both the router and the prerenderer see it.
export function normalisePath(pathname) {
  return (pathname || '/').replace(/\/+$/, '') || '/'
}

// Resolve a pathname to { title, description }. `tables` supplies the
// lookups this module deliberately does not import:
//   chapters:   { [num]: { title, summary } }
//   drills:     { [id]: { title, blurb } }
//   dictionary: (path) => a dictionary page object, or null. The prerenderer
//               passes it. The browser does not (the word data is not in the
//               first bundle): there the answer carries pageOwned: true, and
//               the page sets its own title once its data has loaded
//               (usePageMeta in src/premium/lib/title.js), so RouteChrome
//               leaves the prerendered title alone.
export function metaForPath(pathname, tables = {}) {
  const path = normalisePath(pathname)
  const chapters = tables.chapters || {}
  const drills = tables.drills || {}

  if (STATIC_META[path]) {
    const { title, description } = STATIC_META[path]
    return { title, description }
  }

  if (DICTIONARY_PAGE_PATH.test(path)) {
    const page = tables.dictionary ? tables.dictionary(path) : null
    if (page) return dictionaryPageMeta(page)
    const { title, description } = STATIC_META['/dictionary']
    return { title, description, pageOwned: true }
  }

  let m = path.match(/^\/lessons\/(\d+)$/)
  if (m) {
    const n = Number(m[1])
    const ch = chapters[n] || {}
    return { title: lessonTitle(n, ch.title), description: lessonDescription(n, ch.title, ch.summary) }
  }

  m = path.match(/^\/quizzes\/(\d+)$/)
  if (m) {
    const n = Number(m[1])
    const ch = chapters[n] || {}
    return { title: quizTitle(n, ch.title), description: quizDescription(n, ch.title) }
  }

  m = path.match(/^\/drill\/([a-z0-9-]+)$/)
  if (m) {
    const d = drills[m[1]] || {}
    return { title: drillTitle(d.title), description: drillDescription(d.title, d.blurb) }
  }

  return { title: STATIC_META['/'].title, description: DEFAULT_DESCRIPTION }
}

export function titleForPath(pathname, tables) {
  return metaForPath(pathname, tables).title
}
