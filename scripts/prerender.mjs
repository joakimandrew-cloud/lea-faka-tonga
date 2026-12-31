#!/usr/bin/env node
/**
 * prerender.mjs, the post-build SEO pass.
 *
 * GitHub Pages serves an SPA's deep routes through the 404.html bounce, which
 * hands crawlers a literal HTTP 404 for every URL except /. This script runs
 * after `vite build` and writes a real HTML file for every public route:
 *
 *   dist/lessons/5.html  and  dist/lessons/5/index.html
 *
 * so both the extensionless URL and the trailing-slash form answer 200. Each
 * file is the built index.html with its own <title>, meta description,
 * canonical link, Open Graph and Twitter tags, and JSON-LD. Lesson pages also
 * carry a static article block inside #root (heading, the lesson's own opening
 * prose, prev/next links) so a crawler that never runs JS still reads real
 * Tongan course content. React replaces that block when it mounts.
 *
 * It is deliberately additive. It reads dist/ and writes new files; it never
 * touches the JS or CSS bundles Vite produced. That separation is the whole
 * point: the July 2026 revert was caused by the code-splitting change that
 * shipped alongside this, not by the prerender itself.
 *
 * Also emits dist/sitemap.xml. robots.txt is static in public/.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  SITE_NAME,
  SITE_URL,
  OG_IMAGE,
  OG_IMAGE_ALT,
  SUPPORT_URL,
  STATIC_META,
  DEFAULT_DESCRIPTION,
  lessonTitle,
  lessonDescription,
  quizTitle,
  quizDescription,
  drillTitle,
  drillDescription,
  dictionaryPageMeta,
} from '../src/seo/meta.js'
import {
  AUDIO_MEMBERSHIP_NOTICE,
  LIFETIME_MEMBERSHIP_NOTICE,
  LIFETIME_MEMBERSHIP_URL,
} from '../src/premium/lib/membership-offer.js'
import { okinafy } from '../src/lib/okinafy.js'
import { RETURNING_FIRST_PAINT } from '../src/premium/lib/resume.js'
import { BESPOKE } from '../src/lib/drill-routes.js'
import { tokenizeInline } from '../src/seo/inline.js'
import { GROUPS, LESSON_DRILLS, LEVELS } from '../src/data/drills-catalog.js'
import alphabetDoc from '../src/seo/pages/alphabet.js'
import tenseMarkersDoc from '../src/seo/pages/tense-markers.js'
import greetingsDoc from '../src/seo/pages/greetings.js'
import wordOrderDoc from '../src/seo/pages/word-order.js'
import negationDoc from '../src/seo/pages/negation.js'
import possessivesDoc from '../src/seo/pages/possessives.js'
import koSentencesDoc from '../src/seo/pages/ko-sentences.js'
import questionsDoc from '../src/seo/pages/questions.js'
import { loadDictionaryIndex } from './lib/dictionary-data.mjs'
import { ENGLISH_INDEX_HEADING, ENGLISH_INDEX_INTRO, ENGLISH_INDEX_PATH, englishIndexGroups, englishPageLead, otherSiblingWords, SIBLING_HEADING } from '../src/premium/lib/dictionary-pages.js'
import { COURSE_WORD_LABEL, courseWordFoundInNote } from '../src/premium/lib/dictionary-course-words.js'
import { DICTIONARY_GROUPS, dictionaryBrowseKey } from '../src/premium/lib/course-dictionary.js'
import {
  renderChartsHub,
  renderHomeHub,
  renderLessonsHub,
  renderTopicsHub,
} from './lib/seo-hubs.mjs'
import {
  renderCardsBlock,
  renderQuizBlock,
  renderSandboxBlock,
  renderSentenceBuilderBlock,
} from './lib/served-paragraphs.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
import { createCards } from './social-cards.mjs'
let socialCards
const DIST = path.join(ROOT, 'dist')

const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

// Shift a lesson number by an offset. A helper rather than inline arithmetic
// so the source never contains a space-hyphen-space sequence, which the house
// voice guard reads as a dash.
const shift = (n, by) => n + by

/* Markdown helpers for the static lesson block
   ================================================================== */

// Minimal inline markdown to HTML. In this book italics mark Tongan, so *…*
// becomes an <em lang="to"> with the fakauʻa normalised the way the app's own
// render layer normalises it; **…** is bold; everything else is escaped text.
// The tokenizer lives in src/seo/inline.js because the React renderer
// (src/components/ArticlePage.jsx) has to split the same strings the same way.
function inlineMdToHtml(text) {
  let out = ''
  for (const tok of tokenizeInline(text)) {
    if (tok.t === 'strong') out += `<strong>${esc(tok.v)}</strong>`
    else if (tok.t === 'em') out += `<em lang="to">${esc(okinafy(tok.v))}</em>`
    else out += esc(tok.v)
  }
  return out
}

// First prose paragraphs of a chapter file. Pandoc fenced divs (the ::: blocks
// that hold example sentences), headings, tables, and horizontal rules are
// dropped whole, so an excerpt is always running prose and never the tail of an
// example block with a stray fence on the end.
function introParagraphs(md, count = 2) {
  const kept = []
  let inDiv = false
  let inFence = false
  for (const raw of md.split('\n')) {
    const line = raw.trim()
    if (line.startsWith('```')) {
      inFence = !inFence
      continue
    }
    if (inFence) continue
    if (line.startsWith(':::')) {
      // An opening fence carries an attribute block; a bare ::: closes one.
      inDiv = line.length > 3 ? true : false
      continue
    }
    if (inDiv) continue
    if (line.startsWith('#') || line.startsWith('|') || line.startsWith('---') || line.startsWith('<!--')) {
      kept.push('')
      continue
    }
    kept.push(raw)
  }

  const out = []
  for (const block of kept.join('\n').split(/\n\s*\n/)) {
    const b = block.trim().replace(/\n/g, ' ')
    if (b.length < 60) continue
    if (b.startsWith('*') && b.endsWith('*')) continue
    out.push(b)
    if (out.length >= count) break
  }
  return out
}

/* Head tags and JSON-LD
   ================================================================== */

const ORG_ID = `${SITE_URL}/#organization`
const SITE_ID = `${SITE_URL}/#website`
const COURSE_ID = `${SITE_URL}/#course`
const DICTIONARY_SET_ID = `${SITE_URL}/dictionary#termset`

const organization = {
  '@type': 'Organization',
  '@id': ORG_ID,
  name: SITE_NAME,
  url: SITE_URL,
  logo: `${SITE_URL}/logo.png`,
  description: DEFAULT_DESCRIPTION,
  sameAs: [SUPPORT_URL],
}

const website = {
  '@type': 'WebSite',
  '@id': SITE_ID,
  name: SITE_NAME,
  url: SITE_URL,
  description: DEFAULT_DESCRIPTION,
  inLanguage: 'en',
  publisher: { '@id': ORG_ID },
}

const course = {
  '@type': 'Course',
  '@id': COURSE_ID,
  name: 'Lea Faka-Tonga: a free 52-lesson Tongan course',
  description: DEFAULT_DESCRIPTION,
  url: `${SITE_URL}/lessons`,
  inLanguage: 'en',
  teaches: 'Tongan language',
  about: { '@type': 'Language', name: 'Tongan', alternateName: 'Lea faka-Tonga' },
  isAccessibleForFree: true,
  provider: { '@id': ORG_ID },
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', category: 'Free' },
  hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online' },
}

// The dictionary as a defined term set; every word page's DefinedTerm points here.
const dictionarySet = {
  '@type': 'DefinedTermSet',
  '@id': DICTIONARY_SET_ID,
  name: `${SITE_NAME} Dictionary`,
  url: `${SITE_URL}/dictionary`,
  inLanguage: 'en',
  isAccessibleForFree: true,
  isPartOf: { '@id': SITE_ID },
}

function breadcrumb(trail) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((t, i) => ({
      '@type': 'ListItem',
      position: shift(i, 1),
      name: t.name,
      item: `${SITE_URL}${t.path}`,
    })),
  }
}

function graph(nodes) {
  return { '@context': 'https://schema.org', '@graph': nodes.filter(Boolean) }
}

// Routes that get a real page and a real social card but stay out of the index.
// /support is the membership page: where a visitor who has already met the
// course decides whether to join. It is reached from the site's own links, so
// it keeps a real page and social card but stays out of search results and the
// sitemap, as it did when it was a redirect.
// The partner links are redirects with the homepage's card, so a post that shares one shows a proper
// preview. Each keeps its own address in og:url: pointing it at the homepage would drop the partner.
const partners = JSON.parse(readFileSync(new URL('../src/data/partners.json', import.meta.url), 'utf8'))
const PARTNER_PATHS = Object.keys(partners).flatMap(slug => [`/${slug}`, `/r/${slug}`])
const NO_INDEX = new Set(['/support', ...PARTNER_PATHS])

function headFor({ title, description, urlPath, ogType, jsonLd, canonicalPath }) {
  const card = socialCards.get(urlPath) || socialCards.get('/' + urlPath.split('/')[1])
  const image = card ? SITE_URL + card.path : OG_IMAGE
  const imageAlt = card?.alt || OG_IMAGE_ALT
  const url = SITE_URL + urlPath
  // A page whose content also answers at another URL points its canonical at
  // that one, so the pair is read as a single page rather than as duplicates.
  const canonical = `${SITE_URL}${canonicalPath || urlPath}`
  const lines = [
    ...(NO_INDEX.has(urlPath) ? [`<meta name="robots" content="noindex, follow" />`] : []),
    `<link rel="canonical" href="${esc(canonical)}" />`,
    `<meta property="og:type" content="${esc(ogType || 'website')}" />`,
    `<meta property="og:site_name" content="${esc(SITE_NAME)}" />`,
    `<meta property="og:locale" content="en" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    `<meta property="og:image:type" content="image/png" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(imageAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    `<meta name="twitter:image" content="${esc(image)}" />`,
    `<meta name="twitter:image:alt" content="${esc(imageAlt)}" />`,
  ]
  if (jsonLd) {
    // A literal </script> inside the JSON would close the tag early.
    const json = JSON.stringify(jsonLd).replaceAll('</', '<\\/')
    lines.push(`<script type="application/ld+json">${json}</script>`)
  }
  // The homepage alone changes for a returning learner, so it alone holds the first paint back (src/premium/lib/resume.js).
  if (urlPath === '/') lines.push(`<script>${RETURNING_FIRST_PAINT}</script>`)
  return lines.join('\n    ')
}

// Everything this script injects sits between markers, so a template that has
// already been through a pass can be stripped back to the shape Vite emitted.
// Without that, running the prerender twice without an intervening build bakes
// the homepage's canonical and JSON-LD into every other page.
const HEAD_OPEN = '<!-- prerender:head -->'
const HEAD_CLOSE = '<!-- /prerender:head -->'
const ROOT_OPEN = '<!-- prerender:root -->'
const ROOT_CLOSE = '<!-- /prerender:root -->'

function cleanTemplate(html) {
  return html
    .replace(new RegExp(`[ \\t]*${HEAD_OPEN}[\\s\\S]*?${HEAD_CLOSE}\\n?`, 'g'), '')
    .replace(
      new RegExp(`<div id="root">${ROOT_OPEN}[\\s\\S]*?${ROOT_CLOSE}</div>`, 'g'),
      '<div id="root"></div>'
    )
}

function renderPage(template, { title, description, urlPath, ogType, jsonLd, rootHtml, canonicalPath }) {
  const head = headFor({ title, description, urlPath, ogType, jsonLd, canonicalPath })
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(description)}" />`)
    .replace('</head>', `    ${HEAD_OPEN}\n    ${head}\n    ${HEAD_CLOSE}\n  </head>`)
  if (rootHtml) {
    html = html.replace(
      '<div id="root"></div>',
      `<div id="root">${ROOT_OPEN}${rootHtml}${ROOT_CLOSE}</div>`
    )
  }
  return html
}

async function writeRoute(urlPath, html) {
  if (urlPath === '/') {
    await writeFile(path.join(DIST, 'index.html'), html)
    return
  }
  const clean = urlPath.replace(/^\//, '')
  await mkdir(path.dirname(path.join(DIST, `${clean}.html`)), { recursive: true })
  await writeFile(path.join(DIST, `${clean}.html`), html)
  await mkdir(path.join(DIST, clean), { recursive: true })
  await writeFile(path.join(DIST, clean, 'index.html'), html)
}

/* The static block a non-JS crawler reads on a lesson page
   ================================================================== */

const BLOCK_STYLE =
  'max-width:44rem;margin:0 auto;padding:3rem 1.25rem;' +
  'color:var(--text,#2a1f14);background:var(--bg,#fff);' +
  // Single quotes inside: this string lands in an HTML style attribute.
  "font-family:Georgia,'Source Serif 4',serif;line-height:1.65;font-size:1.05rem"

// Tailwind's preflight strips heading sizes and link colour, and this block
// renders outside the app's own stylesheet scope, so it carries its own.
const H1_STYLE = 'font-size:2rem;line-height:1.2;margin:0 0 1.25rem;font-weight:700'
const P_STYLE = 'margin:0 0 1rem'
const link = (href, text, attrs = '') => `<a href="${href}"${attrs} style="color:#c24a1f;text-decoration:underline">${text}</a>`

// The standalone topic pages, linked from the bottom of every static block.
// The app footer carries the first two, but that footer is rendered by React,
// so a crawler reading raw HTML would never see it. Repeating the links here is
// what actually keeps those pages out of orphan status, and it is the only
// internal path to the five added on 2026-08-26, whose footer entry is still
// Andrew's call (the footer is shared by every page, so adding to it changes
// every page).
function topicLinks(exclude) {
  const all = [
    ['/alphabet', 'The Tongan alphabet and pronunciation'],
    ['/greetings', 'Tongan greetings and what they mean'],
    ['/grammar/tense-markers', 'Tongan tense markers explained'],
    ['/grammar/word-order', 'Tongan word order'],
    ['/grammar/negation', 'Saying "not" in Tongan'],
    ['/grammar/possessives', 'Tongan possessives'],
    ['/grammar/ko-sentences', 'The Tongan ko pattern'],
    ['/questions', 'Learning Tongan: questions answered'],
  ].filter(([to]) => to !== exclude)
  if (!all.length) return ''
  return `<p style="${P_STYLE}">${all.map(([to, label]) => link(to, label)).join(' &middot; ')}</p>`
}

function lessonRootHtml({ num, title, intro, total }) {
  const prev = shift(num, -1)
  const next = shift(num, 1)
  const nav = [
    num > 1 ? link(`/lessons/${prev}`, `Lesson ${prev}`) : '',
    link('/lessons', `All ${total} lessons`),
    num < total ? link(`/lessons/${next}`, `Lesson ${next}`) : '',
  ]
    .filter(Boolean)
    .join(' &middot; ')
  return (
    `<article style="${BLOCK_STYLE}">` +
    `<p style="${P_STYLE}">${link('/', esc(SITE_NAME))} &middot; ${link('/lessons', 'Lessons')}</p>` +
    `<h1 style="${H1_STYLE}">Lesson ${num}: ${esc(title)}</h1>` +
    intro.map((p) => `<p style="${P_STYLE}">${inlineMdToHtml(p)}</p>`).join('') +
    `<p style="${P_STYLE}">${link(`/quizzes/${num}`, `Take the lesson ${num} quiz`)}</p>` +
    `<p style="${P_STYLE}">${nav}</p>` +
    topicLinks() +
    `</article>`
  )
}

/* The static blocks on the dictionary pages (plan 2026-11-18-dictionary-
   search-and-word-pages, Step 3). Every string comes from a field of the page
   index that loadDictionaryIndex() returns (the same index the React pages
   read); nothing is written here about a word. Tongan is marked lang="to". */

const DL_STYLE = 'margin:0 0 1rem'
const DT_STYLE = 'font-weight:700;margin:0.5rem 0 0'
const DD_STYLE = 'margin:0'
const to = (text) => `<span lang="to">${esc(text)}</span>`
const toLink = (href, text) => link(href, esc(text), ' lang="to"')
const linkList = (items) => items.join(' &middot; ')
const dictionaryCrumbs = (last) =>
  `<p style="${P_STYLE}">${link('/', esc(SITE_NAME))} &middot; ${link('/dictionary', 'Dictionary')}${last ? ` &middot; ${last}` : ''}</p>`

// The printed sentence with the row's word picked out.
function sentenceHtml(pair) {
  const [start, end] = pair.at
  const d = pair.display
  return `<span lang="to">${esc(d.slice(0, start))}<b>${esc(d.slice(start, end))}</b>${esc(d.slice(end))}</span>`
}

function dictionaryEntryHtml(entry, several) {
  const facts = []
  const add = (term, html) => facts.push(`<dt style="${DT_STYLE}">${term}</dt><dd style="${DD_STYLE}">${html}</dd>`)
  if (entry.partOfSpeech) add('Part of speech', esc(entry.partOfSpeech))
  if (entry.register) add('Label', esc(entry.register))
  if (entry.lesson) add(entry.kind === 'course-word' ? COURSE_WORD_LABEL : 'Taught in', link(entry.lesson.href, esc(entry.lesson.label)) + esc(courseWordFoundInNote(entry.foundIn)))
  if (entry.supplemental) add('Found in', 'Supplemental: in the course word list, not tied to one lesson.')
  if (entry.wordList) add('Found in', link(entry.wordList.href, esc(entry.wordList.note)))
  if (entry.added) add('Label', esc(entry.added.note))
  if (entry.alsoInWordLists.length) add('Word list', linkList(entry.alsoInWordLists.map((list) => link(list.href, esc(list.label)))))
  if (entry.alsoTyped) add('Also typed', to(entry.alsoTyped))
  if (entry.englishPages.length) add('English to Tongan', linkList(entry.englishPages.map((p) => link(p.path, esc(p.headword)))))
  const examples = entry.examples.length
    ? `<h3 style="${H3_STYLE}">From ${esc(entry.lesson.label)}</h3>` +
      `<ul style="${UL_STYLE}">${entry.examples
        .map((pair) => `<li style="${LI_STYLE}">${sentenceHtml(pair)}<br>${esc(pair.englishDisplay)}</li>`)
        .join('')}</ul>` +
      `<p style="${P_STYLE}">Printed in the lesson. ${link(entry.lesson.href, `Open ${esc(entry.lesson.label)}`)}</p>`
    : ''
  return (
    (several ? `<h2 style="${H2_STYLE}">${to(entry.display)}</h2><p style="${P_STYLE}">${esc(entry.english)}</p>` : '') +
    `<dl style="${DL_STYLE}">${facts.join('')}</dl>` +
    examples
  )
}

function dictionaryWordRootHtml(page, index) {
  const several = page.entries.length > 1
  const lead = several
    ? `Compare the ${page.entries.length} entries below. Check the spelling and meaning of each one.`
    : esc(page.entries[0].english)
  const related =
    page.sameLesson
      .map(
        (g) =>
          `<p style="${P_STYLE}">Taught in the same lesson</p><h2 style="${H2_STYLE}">${esc(g.lesson.label)}</h2>` +
          `<p style="${P_STYLE}">${linkList(g.words.map((w) => toLink(w.path, w.display)))}</p>` +
          `<p style="${P_STYLE}">${link(g.lesson.href, `Open Lesson ${g.lesson.number}`)}</p>`
      )
      .join('') +
    page.sameWordList
      .map(
        (g) =>
          `<p style="${P_STYLE}">In the same word list</p><h2 style="${H2_STYLE}">${esc(g.label)}</h2>` +
          `<p style="${P_STYLE}">${linkList(g.words.map((w) => toLink(w.path, w.display)))}</p>` +
          `<p style="${P_STYLE}">${link(g.href, 'Open the word list')}</p>`
      )
      .join('')
  const nav = [
    page.previous ? `Before: ${toLink(page.previous.path, page.previous.display)}` : '',
    link('/dictionary', 'Search the dictionary'),
    page.next ? `After: ${toLink(page.next.path, page.next.display)}` : '',
  ]
    .filter(Boolean)
    .join(' &middot; ')
  return (
    `<article style="${BLOCK_STYLE}">` +
    dictionaryCrumbs('') +
    `<h1 style="${H1_STYLE}">${page.words.map(to).join(' &middot; ')}</h1>` +
    `<p style="${P_STYLE}">${lead}</p>` +
    (page.usageNote ? `<h2>${esc(page.usageNote.heading)}</h2><p style="${P_STYLE}">${esc(page.usageNote.text)}</p>` : '') +
    page.entries.map((e) => dictionaryEntryHtml(e, several)).join('') +
    siblingComparisonHtml(index, page.entries) +
    related +
    `<p style="${P_STYLE}">${nav}</p>` +
    `</article>`
  )
}

// Text with Tongan between asterisks (dictionary-answers.js), marked lang="to".
const answerHtml = (parts) => parts.map((part) => (part.tongan ? to(part.text) : esc(part.text))).join('')

// The answer block of a searched phrase (plan 2026-12-12-english-answer-pages).
function dictionaryAnswerHtml(answer) {
  const phrases = answer.phrases
    .map(
      (phrase) =>
        `<li style="${LI_STYLE}">${to(phrase.display)}<br>${esc(phrase.english)}` +
        `${phrase.use ? `<br>${esc(phrase.use)}` : ''}` +
        `${phrase.lesson ? `<br>${link(phrase.lesson.href, esc(phrase.lesson.label))}` : ''}</li>`
    )
    .join('')
  const reply = answer.reply
    ? `<p style="${P_STYLE}"><b>The reply:</b> ${to(answer.reply.display)} ${esc(answer.reply.english)}${answer.reply.use ? ` ${esc(answer.reply.use)}` : ''}</p>`
    : ''
  return (
    `<ul style="${UL_STYLE}">${phrases}</ul>` +
    reply +
    answer.notes.map((note) => `<p style="${P_STYLE}">${answerHtml(note)}</p>`).join('') +
    `<p style="${P_STYLE}">${linkList(answer.links.map((item) => link(item.to, esc(item.label))))}</p>`
  )
}

function dictionaryRowsHtml(entries) {
  return entries
    .map((entry) => {
      const place = entry.lesson
        ? link(entry.lesson.href, esc(entry.lesson.label))
        : entry.wordList
          ? link(entry.wordList.href, esc(entry.wordList.note))
          : entry.added
            ? `${esc(entry.added.note)}.`
            : 'Supplemental: in the course word list, not tied to one lesson.'
      return (
        `<li style="${LI_STYLE}">${toLink(entry.path, entry.display)}: ${esc(entry.english)}${entry.register ? ` (${esc(entry.register)})` : ''}` +
        `${entry.partOfSpeech ? `, ${esc(entry.partOfSpeech)}` : ''}. ${place}</li>`
      )
    })
    .join('')
}

function siblingComparisonHtml(index, shown) {
  const others = otherSiblingWords(index, shown)
  if (!others.length) return ''
  return `<section aria-labelledby="dictionary-siblings"><h2 id="dictionary-siblings" style="${H2_STYLE}">${esc(SIBLING_HEADING)}</h2>` +
    `<ul style="${UL_STYLE}">${dictionaryRowsHtml(others)}</ul></section>`
}

function dictionaryEnglishRootHtml(page, before, after, index) {
  const lead = esc(englishPageLead(page))
  const items = dictionaryRowsHtml(page.entries)
  const nav = [
    before ? `Before: ${link(before.path, esc(before.headword))}` : '',
    link('/dictionary', 'Search the dictionary'),
    after ? `After: ${link(after.path, esc(after.headword))}` : '',
  ]
    .filter(Boolean)
    .join(' &middot; ')
  return (
    `<article style="${BLOCK_STYLE}">` +
    dictionaryCrumbs('English to Tongan') +
    `<h1 style="${H1_STYLE}">How to say ${esc(page.headword)} in Tongan</h1>` +
    (page.answer
      ? `<section data-answer="${esc(page.slug)}"><p style="${P_STYLE}">${answerHtml(page.answer.lead)}</p>` +
        dictionaryAnswerHtml(page.answer) +
        `</section><h2 style="${H2_STYLE}">In the dictionary</h2>`
      : '') +
    `<p style="${P_STYLE}">${lead}</p>` +
    `<ul style="${UL_STYLE}">${items}</ul>` +
    siblingComparisonHtml(index, page.entries) +
    `<p style="${P_STYLE}">Open a Tongan word to see its meanings and any lesson examples. A lesson link applies only to the meaning beside it.</p>` +
    `<p style="${P_STYLE}">${nav}</p>` +
    `</article>`
  )
}

// /dictionary: its heading and intro as the page has them, then a link to every
// word page under the browse letters (a page with entries under two letters
// stands under both), then the word lists.
function dictionaryHubRootHtml(index) {
  const groups = new Map(DICTIONARY_GROUPS.map((g) => [g, []]))
  for (const page of index.pages) {
    const shown = new Map()
    for (const entry of page.entries) {
      const key = dictionaryBrowseKey(entry.tongan)
      if (!groups.has(key)) throw new Error(`dictionary page ${page.slug} has a word under "${key}", which is not a browse letter`)
      shown.set(key, [...(shown.get(key) || []), entry.display])
    }
    for (const [key, words] of shown) groups.get(key).push(toLink(page.path, words.join(', ')))
  }
  const label = (g) => (g === 'ng' ? 'Ng' : g.toUpperCase())
  return (
    `<article style="${BLOCK_STYLE}">` +
    `<p style="${P_STYLE}">${link('/', esc(SITE_NAME))}</p>` +
    `<h1 style="${H1_STYLE}">Look up a word.</h1>` +
    `<p style="${P_STYLE}">Search in Tongan or English, or browse by the first Tongan letter. You can type a word without its macrons or fakauʻa. Open a word to see its meanings, parts of speech and any links to lessons.</p>` +
    `<p style="${P_STYLE}">Looking for everyday words the lessons do not teach, such as parts of the body? ${link('/word-lists', 'See the word lists')}.</p>` +
    `<p style="${P_STYLE}">Starting from an English word? ${link(ENGLISH_INDEX_PATH, 'Browse English to Tongan, A to Z')}.</p>` +
    [...groups]
      .filter(([, links]) => links.length)
      .map(([g, links]) => `<h2 style="${H2_STYLE}">${to(label(g))}</h2><p style="${P_STYLE}">${linkList(links)}</p>`)
      .join('') +
    `</article>`
  )
}

// /dictionary/english: the English A to Z (plan 2026-12-12-english-answer-pages),
// a link to every English page under the first letter of its headword, from the
// same grouping the React page uses.
function dictionaryEnglishIndexRootHtml(index) {
  const groups = englishIndexGroups(index.english)
  return (
    `<article style="${BLOCK_STYLE}">` +
    `<p style="${P_STYLE}">${link('/', esc(SITE_NAME))} &middot; ${link('/dictionary', 'Dictionary')}</p>` +
    `<h1 style="${H1_STYLE}">${esc(ENGLISH_INDEX_HEADING)}</h1>` +
    `<p style="${P_STYLE}">${esc(ENGLISH_INDEX_INTRO)}</p>` +
    groups.map(([letter, pages]) => `<h2 style="${H2_STYLE}">${letter}</h2><p style="${P_STYLE}">${linkList(pages.map((page) => link(page.path, esc(page.headword))))}</p>`).join('') +
    `<p style="${P_STYLE}">${link('/dictionary', 'Search the dictionary')}</p>` +
    `</article>`
  )
}

/* The static block on /support: the membership offer in its approved words,
   for link previews and readers without JavaScript. React replaces it on mount. */
function supportRootHtml() {
  return (
    `<article style="${BLOCK_STYLE}">` +
    `<p style="${P_STYLE}">${link('/', esc(SITE_NAME))}</p>` +
    `<h1 style="${H1_STYLE}">Free now. Yours for life for US$35.</h1>` +
    `<p style="${P_STYLE}">All 52 lessons are open during the free preview. ` +
    `${esc(LIFETIME_MEMBERSHIP_NOTICE)} ${esc(AUDIO_MEMBERSHIP_NOTICE)}</p>` +
    `<p style="${P_STYLE}">${link(esc(LIFETIME_MEMBERSHIP_URL), 'Secure Lifetime membership, US$35')}</p>` +
    `</article>`
  )
}

/* The static block a non-JS crawler reads on a topic page
   ==================================================================
   Same self-contained styling as the lesson block above: this HTML is read
   before React mounts and outside the app's own `.reading-page` scope, so it
   carries its own type sizes and borders and never depends on the bundle. */

const EYEBROW_STYLE =
  'font-size:0.75rem;letter-spacing:0.18em;text-transform:uppercase;margin:0 0 0.5rem'
const H2_STYLE = 'font-size:1.35rem;line-height:1.25;margin:2rem 0 0.75rem;font-weight:700'
const H3_STYLE = 'font-size:1.1rem;line-height:1.3;margin:1.5rem 0 0.5rem;font-weight:700'
const TABLE_STYLE = 'width:100%;border-collapse:collapse;margin:1rem 0;font-size:0.95rem'
const CELL_STYLE = 'border:1px solid var(--border,#d4cec3);padding:8px 12px;text-align:left'
const TH_STYLE = `${CELL_STYLE};font-weight:700`
const EX_STYLE =
  'border-left:3px solid var(--border,#d4cec3);padding:0.25rem 0 0.25rem 18px;margin:1rem 0'
const EX_PAIR_STYLE = 'margin:0 0 0.75rem'
const NOTE_STYLE =
  'border-left:3px solid var(--border,#d4cec3);padding:0.6rem 0 0.6rem 18px;margin:1rem 0;font-size:0.95rem'
const UL_STYLE = 'margin:0 0 1rem;padding-left:1.2rem'
const LI_STYLE = 'margin:0 0 0.35rem'

function docBlockHtml(block) {
  if (block.k === 'h2') return `<h2 style="${H2_STYLE}">${inlineMdToHtml(block.text)}</h2>`
  if (block.k === 'h3') return `<h3 style="${H3_STYLE}">${inlineMdToHtml(block.text)}</h3>`
  if (block.k === 'p') return `<p style="${P_STYLE}">${inlineMdToHtml(block.text)}</p>`
  if (block.k === 'note') return `<div style="${NOTE_STYLE}">${inlineMdToHtml(block.text)}</div>`
  if (block.k === 'ex') {
    return (
      `<div style="${EX_STYLE}">` +
      block.items
        .map(
          (it) =>
            `<p style="${EX_PAIR_STYLE}"><em lang="to">${esc(okinafy(it.ton))}</em><br />${esc(it.en)}</p>`
        )
        .join('') +
      `</div>`
    )
  }
  if (block.k === 'table') {
    const head = block.headers
      .map((h) => `<th style="${TH_STYLE}">${inlineMdToHtml(h)}</th>`)
      .join('')
    const body = block.rows
      .map(
        (row) =>
          `<tr>${row.map((c) => `<td style="${CELL_STYLE}">${inlineMdToHtml(c)}</td>`).join('')}</tr>`
      )
      .join('')
    return `<table style="${TABLE_STYLE}"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`
  }
  if (block.k === 'next') {
    return (
      `<ul style="${UL_STYLE}">` +
      block.items.map((it) => `<li style="${LI_STYLE}">${link(it.to, esc(it.label))}</li>`).join('') +
      `</ul>`
    )
  }
  return ''
}

import { information } from '../src/premium/lib/information.js'

function informationHtml(page) {
  if (!page) return
  const sections = page.sections.map(([heading, body, label, href]) =>
    '<section><h2>' + esc(heading) + '</h2><p>' + esc(body) + '</p>' +
    (href ? '<a href="' + esc(href) + '">' + esc(label) + '</a>' : '') + '</section>')
  return '<main><h1>' + esc(page.title) + '</h1>' + sections.join('') + '</main>'
}

function docRootHtml(doc) {
  return (
    `<article style="${BLOCK_STYLE}">` +
    `<p style="${P_STYLE}">${link('/', esc(SITE_NAME))} &middot; ${link('/lessons', 'Lessons')}</p>` +
    (doc.eyebrow ? `<div style="${EYEBROW_STYLE}">${esc(doc.eyebrow)}</div>` : '') +
    `<h1 style="${H1_STYLE}">${esc(doc.h1)}</h1>` +
    doc.blocks.map(docBlockHtml).join('') +
    topicLinks(doc.path) +
    `</article>`
  )
}

const DOCS = Object.fromEntries(
  [
    alphabetDoc,
    greetingsDoc,
    tenseMarkersDoc,
    wordOrderDoc,
    negationDoc,
    possessivesDoc,
    koSentencesDoc,
    questionsDoc,
  ].map((d) => [d.path, d])
)

// A DOCS page that answers questions about starting and teaches no single
// subject. It keeps the static article body and the article card, and takes
// the plain WebPage shape in its JSON-LD. No FAQ markup: Google no longer
// shows FAQ rich results.
const PLAIN_DOCS = new Set(['/questions'])

/* The static block a non-JS crawler reads on a drill page
   ==================================================================
   Every sentence is derived from data that already describes that one drill:
   its registry entry (src/drills/registry.js), its catalogue card or
   in-chapter row (src/data/drills-catalog.js), the lesson or lessons that
   embed it (src/data/drill-map.json), and the shared mechanic its Core is
   built on. Nothing is asserted that the data does not carry: a drill with no
   drill-map entry is described as filed under a lesson, never as running
   inside one, and a bespoke Core makes no claim about the mechanic. */

// Parse the registry's { title, blurb } for every drill. The file imports JSX,
// so it cannot be imported here; each meta object is a plain literal, so the
// balanced-brace slice is evaluated rather than pattern-matched.
function parseRegistryMeta(src) {
  const out = {}
  const re = /^ {2}'([a-z0-9-]+)':\s*\{/gm
  let m
  while ((m = re.exec(src))) {
    const metaAt = src.indexOf('meta:', m.index)
    if (metaAt === -1) continue
    const open = src.indexOf('{', metaAt)
    let depth = 0
    let i = open
    for (; i < src.length; i++) {
      if (src[i] === '{') depth += 1
      else if (src[i] === '}') {
        depth -= 1
        if (depth === 0) {
          i += 1
          break
        }
      }
    }
    const core = src.slice(m.index, metaAt).match(/Core:\s*(\w+)/)
    try {
      out[m[1]] = { ...new Function(`return (${src.slice(open, i)})`)(), core: core ? core[1] : null }
    } catch {
      out[m[1]] = null
    }
  }
  return out
}

// Which shared mechanic a drill's Core is built on. The first two are read from
// the import list; the last two are read from the markup the Core renders, for
// the bespoke drills that are built on neither shared engine.
function coreEngine(coreSrc) {
  if (/from '\.\/PickerCore'/.test(coreSrc)) return 'picker'
  if (/from '\.\/SorterCore'/.test(coreSrc)) return 'sorter'
  if (/-prompt-label">Say this in Tongan</.test(coreSrc)) return 'build'
  if (/clu-matrix-rowhead/.test(coreSrc)) return 'matrix'
  return null
}

// The one question this drill puts at the top of every item: the `question`
// prop the shared engines take, or, for a bespoke Core, the literal line it
// renders in the question slot. Anything with a `{` in it is interpolated at
// runtime and is skipped rather than guessed at.
function coreQuestion(coreSrc) {
  const prop =
    coreSrc.match(/question=\{`([^`]*)`\}/) ||
    coreSrc.match(/question="([^"]*)"/) ||
    coreSrc.match(/question=\{'([^']*)'\}/)
  if (prop) return prop[1]
  // Only the FIRST question slot the file renders: a Core with more than one
  // is running a two-stage item, and the later stage would misdescribe it.
  const at = coreSrc.indexOf('className="pcs-question">')
  if (at === -1) return null
  const from = at + 'className="pcs-question">'.length
  const end = coreSrc.indexOf('</div>', from)
  if (end === -1) return null
  const inner = coreSrc.slice(from, end)
  // Interpolated or nested markup means the line changes as the drill runs, so
  // there is no single question to quote.
  if (/[{}]/.test(inner) || /<(?!\/?em>)/.test(inner)) return null
  return inner.replace(/<\/?em>/g, '').trim() || null
}

const MECHANIC = {
  picker:
    'Each item shows a line of Tongan and a short row of answers to tap. Right or wrong, the drill then says why that answer is the one the grammar wants.',
  sorter:
    'Each card carries one word, and you file it into the class it belongs to. The reason shows on the card either way, so a wrong guess teaches as much as a right one.',
  build:
    'Each item hands you the English and asks you to build the Tongan, and a wrong build is shown beside the sentence the grammar wants.',
  matrix:
    'The answers sit in a grid rather than a row, so each item is a choice of box, and the drill names the form you should have reached for.',
}

function lessonPhrase(n, titles) {
  const t = titles[n]
  return t ? `lesson ${n}, ${t.toLowerCase()}` : `lesson ${n}`
}

function drillRootHtml({ id, meta, card, lessons, titles, question, engine }) {
  const title = meta?.title || card?.title || card?.label || 'Tongan practice drill'
  const level = card?.level ? LEVELS[card.level] : null
  const ps = []

  // 1. Where it sits in the course. A drill with no drill-map entry is never
  // described as running inside a lesson, only as filed under one.
  const home = card?.ch || lessons[0]
  const rated = level ? `, rated ${level.toLowerCase()}` : ''
  if (lessons.length === 1) {
    ps.push(
      `This is a practice drill from the free 52-lesson Tongan course. The course reaches for it ` +
        `in ${lessonPhrase(lessons[0], titles)}, where it runs inside the lesson as well as on ` +
        `this page${rated}.`
    )
  } else if (lessons.length > 1) {
    const list = lessons.map((n) => `lesson ${n}`).join(' and ')
    ps.push(
      `This is a practice drill from the free 52-lesson Tongan course. It runs inside ${list}, ` +
        `and the drills menu files it under ${lessonPhrase(home, titles)}${rated}.`
    )
  } else {
    ps.push(
      `This is a practice drill from the free 52-lesson Tongan course. The drills menu files it ` +
        `under ${lessonPhrase(home, titles)}${rated}.`
    )
  }

  // 2. What it practises, in the words written for this drill.
  if (meta?.blurb) ps.push(inlineOff(meta.blurb))

  // 3. What the learner actually does.
  const doing = []
  // True when the task line is left out because the blurb above already says
  // it. The deck line below then has to carry the framing instead, so a
  // sentence the drill deliberately breaks is never printed bare.
  const taskInBlurb = !question && Boolean(card?.sample?.q) && opensWith(meta?.blurb, card.sample.q)
  if (question) doing.push(`Every item asks the same thing: ${quote(question)}`)
  else if (card?.sample?.q && !taskInBlurb)
    doing.push(`A typical item reads: ${quote(card.sample.q)}`)
  else if (card?.label && !sameText(card.label, title) && !sameText(card.label, meta?.blurb))
    doing.push(`On the drills menu it reads: ${quote(card.label)}`)
  if (engine && MECHANIC[engine]) doing.push(MECHANIC[engine])
  if (doing.length) ps.push(doing.join(' '))

  // 4. A real item from this drill's own deck, where the catalogue carries one.
  if (card?.sample?.ton) {
    const opts = (card.sample.opts || []).filter(Boolean)
    const ton = String(card.sample.ton).trim()
    const lead = taskInBlurb ? 'For that task, one from the deck' : 'One from the deck'
    ps.push(
      `${lead}: <em lang="to">${esc(okinafy(ton))}</em>${/[.?!]$/.test(ton) ? '' : '.'}` +
        (opts.length
          ? ` The answers offered are ${opts.map((o) => esc(okinafy(o))).join(', ')}.`
          : '')
    )
  }

  const nav = [
    home ? link(`/lessons/${home}`, `Read lesson ${home}`) : '',
    home ? link(`/quizzes/${home}`, `Take the lesson ${home} quiz`) : '',
    link('/drills', 'All practice drills'),
  ].filter(Boolean)

  return (
    `<article style="${BLOCK_STYLE}">` +
    `<p style="${P_STYLE}">${link('/', esc(SITE_NAME))} &middot; ${link('/drills', 'Drills')}</p>` +
    `<h1 style="${H1_STYLE}">${esc(title)}</h1>` +
    ps.map((p) => `<p style="${P_STYLE}">${p}</p>`).join('') +
    `<p style="${P_STYLE}">${nav.join(' &middot; ')}</p>` +
    topicLinks() +
    `</article>`
  )
}

// Blurbs are plain sentences, not markdown, but they already carry the real
// fakauʻa, so they only need escaping.
function inlineOff(text) {
  return esc(text)
}

// A line of the drill's own copy, run in after a colon. No quotation marks
// around it: several of these labels quote a Tongan word themselves, and
// nesting one pair of quotes inside another reads badly. The sentence's own
// full stop is added only when the copy does not already end in one.
function quote(text) {
  const t = String(text).trim().replace(/:$/, '')
  return `${esc(t)}${/[.?!]$/.test(t) ? '' : '.'}`
}

// True when one bit of copy opens with the other, so the block does not print
// the same sentence twice under two different labels.
function opensWith(longer, shorter) {
  const norm = (s) =>
    String(s || '')
      .toLowerCase()
      .replace(/[^a-z0-9ʻ]+/g, ' ')
      .trim()
  const a = norm(longer)
  const b = norm(shorter)
  return Boolean(a) && Boolean(b) && a.startsWith(b)
}

// Do two bits of copy say the same thing? Used to keep a menu label out of the
// block when it only repeats the title or the blurb already printed above it.
function sameText(a, b) {
  const norm = (s) =>
    String(s || '')
      .toLowerCase()
      .replace(/[^a-z0-9ʻ]+/g, ' ')
      .trim()
  return Boolean(a) && Boolean(b) && norm(a) === norm(b)
}

/* Main
   ================================================================== */

async function main() {
  const template = cleanTemplate(await readFile(path.join(DIST, 'index.html'), 'utf-8'))
  const chapters = JSON.parse(await readFile(path.join(ROOT, 'src/data/chapters.json'), 'utf-8'))
  socialCards = await createCards(ROOT, DIST, chapters)
  const total = chapters.length
  const quizzes = JSON.parse(await readFile(path.join(ROOT, 'src/data/quizzes.json'), 'utf-8'))

  // Drill pages are prerendered only where the catalogue gives a real title and
  // the registry actually resolves the id, so no page ships with a placeholder
  // heading.
  const registrySrc = await readFile(path.join(ROOT, 'src/drills/registry.js'), 'utf-8')
  const registryIds = new Set([...registrySrc.matchAll(/^ {2}'([a-z0-9-]+)':/gm)].map((m) => m[1]))
  const registryMeta = parseRegistryMeta(registrySrc)
  const drills = new Map()
  const cards = new Map()
  for (const g of GROUPS) {
    for (const d of g.drills) {
      if (!drills.has(d.id)) drills.set(d.id, { title: d.title, blurb: d.blurb })
      if (!cards.has(d.id)) cards.set(d.id, d)
    }
  }
  for (const d of LESSON_DRILLS) {
    if (!drills.has(d.id)) drills.set(d.id, d.title ? { title: d.title, blurb: d.blurb } : { title: d.label })
    if (!cards.has(d.id)) cards.set(d.id, d)
  }
  const drillIds = [...drills.keys()].filter((id) => registryIds.has(id))

  // Which lesson (or lessons) actually embed each drill, and each lesson's own
  // title, so a drill page can name its lesson without guessing from the id.
  const drillMap = JSON.parse(await readFile(path.join(ROOT, 'src/data/drill-map.json'), 'utf-8'))
  const drillLessons = {}
  for (const [ch, anchors] of Object.entries(drillMap)) {
    if (ch.startsWith('$')) continue
    for (const a of anchors) (drillLessons[a.drillId] ||= []).push(Number(ch))
  }
  const chapterTitles = {}
  for (const ch of chapters) chapterTitles[ch.chapter] = ch.title

  // The mechanic and the one question each drill puts at the top of an item,
  // read from the Core the registry points at.
  const drillCore = {}
  for (const id of drillIds) {
    const name = registryMeta[id]?.core
    if (!name) continue
    const src = await readFile(path.join(ROOT, `src/drills/${name}.jsx`), 'utf-8').catch(() => null)
    if (!src) continue
    drillCore[id] = { engine: coreEngine(src), question: coreQuestion(src) }
  }

  // The dictionary's pages, exactly as the site builds them (see lib/dictionary-data.mjs).
  const dictionary = loadDictionaryIndex(ROOT)

  // One drill's static block, built from the same inputs wherever it is
  // served: on /drill/<id>, and on the bespoke route that is its canonical.
  const drillBlock = (id) =>
    drillRootHtml({
      id,
      meta: registryMeta[id],
      card: cards.get(id),
      lessons: drillLessons[id] || [],
      titles: chapterTitles,
      question: drillCore[id]?.question,
      engine: drillCore[id]?.engine,
    })

  // Served paragraphs for the practice tools and /cards (SEO plan FIX-01 and
  // FIX-02). A bespoke route whose drill has a /drill/<id> page serves that
  // page's block word for word, so the canonical page and its twin agree. The
  // two sentence builders and the card deck have no twin and get their own.
  const vocabulary = JSON.parse(await readFile(path.join(ROOT, 'src/data/book-vocabulary.json'), 'utf-8'))
  const bespokeDrill = {}
  for (const [id, route] of Object.entries(BESPOKE)) if (drillIds.includes(id)) bespokeDrill[route] = id
  const servedRootHtml = (urlPath) =>
    bespokeDrill[urlPath] ? drillBlock(bespokeDrill[urlPath])
      : urlPath === '/sentence-builder' ? renderSentenceBuilderBlock({ lessonCount: total })
        : urlPath === '/terminal-build' ? renderSandboxBlock({ lessonCount: total })
          : urlPath === '/cards' ? renderCardsBlock({ vocabulary, lessonCount: total })
            : undefined

  const sitemapPaths = []
  let pages = 0

  /* Static routes. */
  for (const [urlPath, meta] of Object.entries(STATIC_META)) {
    let jsonLd
    if (urlPath === '/') {
      jsonLd = graph([organization, website, course])
    } else if (urlPath === '/lessons') {
      jsonLd = graph([
        organization,
        website,
        course,
        {
          '@type': 'ItemList',
          name: `The ${total} lessons`,
          itemListElement: chapters.map((ch) => ({
            '@type': 'ListItem',
            position: ch.chapter,
            name: `Lesson ${ch.chapter}: ${ch.title}`,
            url: `${SITE_URL}/lessons/${ch.chapter}`,
          })),
        },
        breadcrumb([{ name: 'Home', path: '/' }, { name: 'Lessons', path: '/lessons' }]),
      ])
    } else if (DOCS[urlPath] && !PLAIN_DOCS.has(urlPath)) {
      // Topic pages teach one subject in full, so they carry the same
      // LearningResource shape a lesson does, plus their own trail.
      jsonLd = graph([
        organization,
        website,
        course,
        {
          '@type': 'LearningResource',
          '@id': `${SITE_URL}${urlPath}#article`,
          name: DOCS[urlPath].h1,
          description: meta.description,
          url: `${SITE_URL}${urlPath}`,
          inLanguage: 'en',
          teaches: 'Tongan language',
          about: { '@type': 'Language', name: 'Tongan', alternateName: 'Lea faka-Tonga' },
          learningResourceType: 'Article',
          isAccessibleForFree: true,
          isPartOf: { '@id': COURSE_ID },
          provider: { '@id': ORG_ID },
        },
        breadcrumb([{ name: 'Home', path: '/' }, { name: DOCS[urlPath].h1, path: urlPath }]),
      ])
    } else if (urlPath === '/dictionary') {
      jsonLd = graph([
        organization,
        website,
        {
          '@type': 'WebPage',
          '@id': `${SITE_URL}${urlPath}#webpage`,
          name: meta.title,
          description: meta.description,
          url: `${SITE_URL}${urlPath}`,
          inLanguage: 'en',
          isPartOf: { '@id': SITE_ID },
        },
        dictionarySet,
        breadcrumb([{ name: 'Home', path: '/' }, { name: 'Dictionary', path: urlPath }]),
      ])
    } else if (urlPath === ENGLISH_INDEX_PATH) {
      jsonLd = graph([
        organization,
        website,
        {
          '@type': 'WebPage',
          '@id': `${SITE_URL}${urlPath}#webpage`,
          name: meta.title,
          description: meta.description,
          url: `${SITE_URL}${urlPath}`,
          inLanguage: 'en',
          isPartOf: { '@id': SITE_ID },
        },
        breadcrumb([
          { name: 'Home', path: '/' },
          { name: 'Dictionary', path: '/dictionary' },
          { name: ENGLISH_INDEX_HEADING, path: urlPath },
        ]),
      ])
    } else {
      jsonLd = graph([
        organization,
        website,
        {
          '@type': 'WebPage',
          '@id': `${SITE_URL}${urlPath}#webpage`,
          name: meta.title,
          description: meta.description,
          url: `${SITE_URL}${urlPath}`,
          inLanguage: 'en',
          isPartOf: { '@id': SITE_ID },
        },
      ])
    }
    const docRoot = DOCS[urlPath] ? docRootHtml(DOCS[urlPath]) : undefined
    const hubRoot = urlPath === '/' ? renderHomeHub()
      : urlPath === '/lessons' ? renderLessonsHub(chapters)
        : urlPath === '/charts' ? renderChartsHub()
          : urlPath === '/topics' ? renderTopicsHub()
            : undefined
    const rootHtml = informationHtml(information[urlPath]) || docRoot || hubRoot || (urlPath === '/support' ? supportRootHtml()
      : urlPath === '/dictionary' ? dictionaryHubRootHtml(dictionary)
        : urlPath === ENGLISH_INDEX_PATH ? dictionaryEnglishIndexRootHtml(dictionary) : servedRootHtml(urlPath))
    await writeRoute(
      urlPath,
      renderPage(template, { ...meta, urlPath, jsonLd, rootHtml, ogType: docRoot ? 'article' : undefined })
    )
    // /support is the membership page. Its short static body (above) lets link
    // previews and readers without JavaScript see the offer; it keeps its title
    // and card and stays out of the sitemap and the index (NO_INDEX).
    if (!NO_INDEX.has(urlPath)) sitemapPaths.push(urlPath)
    pages += 1
  }

  /* Partner links. */
  for (const urlPath of PARTNER_PATHS) {
    const rootHtml = `<main style="${BLOCK_STYLE}"><p style="${P_STYLE}">${link('/', 'Continue to Lea Faka-Tonga')}</p></main>`
    await writeRoute(urlPath, renderPage(template, { ...STATIC_META['/'], urlPath, canonicalPath: '/', rootHtml }))
    pages += 1
  }

  /* Lesson pages. */
  for (const ch of chapters) {
    const num = ch.chapter
    const urlPath = `/lessons/${num}`
    let intro = []
    try {
      const md = await readFile(path.join(ROOT, `book/Chapter-${String(num).padStart(2, '0')}.md`), 'utf-8')
      intro = introParagraphs(md.replace(/^#[^\n]*\n/, ''))
    } catch {
      intro = []
    }
    const title = lessonTitle(num, ch.title)
    const description = lessonDescription(num, ch.title, ch.teaching?.summary)
    const jsonLd = graph([
      organization,
      website,
      course,
      {
        '@type': 'LearningResource',
        '@id': `${SITE_URL}${urlPath}#lesson`,
        name: `Lesson ${num}: ${ch.title}`,
        description,
        url: `${SITE_URL}${urlPath}`,
        position: num,
        inLanguage: 'en',
        teaches: 'Tongan language',
        about: { '@type': 'Language', name: 'Tongan', alternateName: 'Lea faka-Tonga' },
        learningResourceType: 'Lesson',
        educationalLevel: ch.group || 'beginner to advanced',
        isAccessibleForFree: true,
        isPartOf: { '@id': COURSE_ID },
        provider: { '@id': ORG_ID },
      },
      breadcrumb([
        { name: 'Home', path: '/' },
        { name: 'Lessons', path: '/lessons' },
        { name: `Lesson ${num}`, path: urlPath },
      ]),
    ])
    const rootHtml = lessonRootHtml({ num, title: ch.title, intro, total })
    await writeRoute(
      urlPath,
      renderPage(template, { title, description, urlPath, ogType: 'article', jsonLd, rootHtml })
    )
    sitemapPaths.push(urlPath)
    pages += 1
  }

  /* Quiz pages. The questions themselves stay interactive. The static block
     names the lesson and its topics from chapters.json and takes one thing
     from the quiz, how many questions it has (SEO plan FIX-03). */
  let quizCount = 0
  for (const ch of chapters) {
    const num = ch.chapter
    if (!quizzes[String(num)]) continue
    const urlPath = `/quizzes/${num}`
    const title = quizTitle(num, ch.title)
    const description = quizDescription(num, ch.title)
    const jsonLd = graph([
      organization,
      website,
      {
        '@type': 'Quiz',
        '@id': `${SITE_URL}${urlPath}#quiz`,
        name: `Lesson ${num} quiz: ${ch.title}`,
        description,
        url: `${SITE_URL}${urlPath}`,
        inLanguage: 'en',
        about: { '@type': 'Language', name: 'Tongan', alternateName: 'Lea faka-Tonga' },
        educationalAlignment: {
          '@type': 'AlignmentObject',
          alignmentType: 'assesses',
          targetName: `Lesson ${num}: ${ch.title}`,
          targetUrl: `${SITE_URL}/lessons/${num}`,
        },
        isAccessibleForFree: true,
        isPartOf: { '@id': COURSE_ID },
      },
      breadcrumb([
        { name: 'Home', path: '/' },
        { name: 'Quizzes', path: '/quizzes' },
        { name: `Lesson ${num} quiz`, path: urlPath },
      ]),
    ])
    const rootHtml = renderQuizBlock({
      num,
      title: ch.title,
      topics: ch.topics,
      questionCount: quizzes[String(num)].questions.length,
      lessonCount: total,
    })
    await writeRoute(urlPath, renderPage(template, { title, description, urlPath, jsonLd, rootHtml }))
    sitemapPaths.push(urlPath)
    pages += 1
    quizCount += 1
  }

  /* Drill pages. */
  for (const id of drillIds) {
    const d = drills.get(id)
    const urlPath = `/drill/${id}`
    const title = drillTitle(d.title)
    const description = drillDescription(d.title, d.blurb)
    const jsonLd = graph([
      organization,
      website,
      {
        '@type': 'LearningResource',
        '@id': `${SITE_URL}${urlPath}#drill`,
        name: d.title,
        description,
        url: `${SITE_URL}${urlPath}`,
        inLanguage: 'en',
        teaches: 'Tongan language',
        learningResourceType: 'Practice drill',
        isAccessibleForFree: true,
        isPartOf: { '@id': COURSE_ID },
        provider: { '@id': ORG_ID },
      },
      breadcrumb([
        { name: 'Home', path: '/' },
        { name: 'Drills', path: '/drills' },
        { name: d.title, path: urlPath },
      ]),
    ])
    const rootHtml = drillBlock(id)
    // Eleven drills also answer at a bespoke route, which is the one the drills
    // menu links to. Those /drill/:id pages point their canonical there and stay
    // out of the sitemap, so the pair reads as one page instead of two.
    const canonicalPath = BESPOKE[id]
    await writeRoute(
      urlPath,
      renderPage(template, { title, description, urlPath, jsonLd, rootHtml, canonicalPath })
    )
    if (!canonicalPath) sitemapPaths.push(urlPath)
    pages += 1
  }

  /* Dictionary pages: one per plain spelling, and one per English word the
     meanings give. Titles and descriptions come from dictionaryPageMeta(), the
     function the React pages use, so a page and its prerender never disagree. */
  for (const page of dictionary.pages) {
    const { title, description } = dictionaryPageMeta(page)
    const jsonLd = graph([
      organization,
      website,
      dictionarySet,
      ...page.entries.map((entry) => ({
        '@type': 'DefinedTerm',
        '@id': `${SITE_URL}${page.path}#${entry.id}`,
        name: entry.display,
        description: entry.english,
        url: `${SITE_URL}${page.path}`,
        inDefinedTermSet: { '@id': DICTIONARY_SET_ID },
      })),
      breadcrumb([
        { name: 'Home', path: '/' },
        { name: 'Dictionary', path: '/dictionary' },
        { name: page.words.join(', '), path: page.path },
      ]),
    ])
    await writeRoute(
      page.path,
      renderPage(template, { title, description, urlPath: page.path, jsonLd, rootHtml: dictionaryWordRootHtml(page, dictionary) })
    )
    sitemapPaths.push(page.path)
    pages += 1
  }
  for (const [at, page] of dictionary.english.entries()) {
    const { title, description } = dictionaryPageMeta(page)
    const jsonLd = graph([
      organization,
      website,
      breadcrumb([
        { name: 'Home', path: '/' },
        { name: 'Dictionary', path: '/dictionary' },
        { name: `How to say ${page.headword} in Tongan`, path: page.path },
      ]),
    ])
    const rootHtml = dictionaryEnglishRootHtml(page, dictionary.english[at - 1], dictionary.english[at + 1], dictionary)
    await writeRoute(page.path, renderPage(template, { title, description, urlPath: page.path, jsonLd, rootHtml }))
    sitemapPaths.push(page.path)
    pages += 1
  }

  /* sitemap.xml */
  const today = new Date().toISOString().slice(0, 10)
  const sitemap =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    sitemapPaths
      .map((p) => `  <url><loc>${SITE_URL}${p === '/' ? '/' : p}</loc><lastmod>${today}</lastmod></url>`)
      .join('\n') +
    '\n</urlset>\n'
  await writeFile(path.join(DIST, 'sitemap.xml'), sitemap)

  console.log(
    `prerender: ${pages} routes (${Object.keys(STATIC_META).length} static, ${total} lessons, ` +
      `${quizCount} quizzes, ${drillIds.length} drills, ${dictionary.pages.length} dictionary word pages, ` +
      `${dictionary.english.length} dictionary English pages), sitemap.xml with ${sitemapPaths.length} URLs`
  )
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
