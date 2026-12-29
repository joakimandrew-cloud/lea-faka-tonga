import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { cwd } from 'node:process'
import { PassThrough } from 'node:stream'
import React from 'react'
import { renderToPipeableStream } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer } from 'vite'
import { BESPOKE } from '../../lib/drill-routes.js'
import { STATIC_META } from '../../seo/meta.js'
import { FREE_PREVIEW_AUDIO_NOTICE, previewNoticeMode } from '../lib/membership-offer.js'
import { loadDictionaryIndex } from '../../../scripts/lib/dictionary-data.mjs'

const partners = JSON.parse(fs.readFileSync(path.join(cwd(), 'src/data/partners.json'), 'utf8'))
const root = cwd()
const documentDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'document')
const localStorageDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
Object.defineProperty(globalThis, 'document', { configurable: true, value: { hidden: false } })
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => null, setItem: () => {} } })
after(() => {
  if (documentDescriptor) Object.defineProperty(globalThis, 'document', documentDescriptor)
  else delete globalThis.document
  if (localStorageDescriptor) Object.defineProperty(globalThis, 'localStorage', localStorageDescriptor)
  else delete globalThis.localStorage
})
const source = relative => fs.readFileSync(path.join(root, relative), 'utf8')
const canonicalApp = source('src/App.jsx')
const premiumApp = source('src/premium/App.jsx')
const routePaths = text => [...text.matchAll(/<Route\b[^>]*\bpath="([^"]+)"/g)].map(match => match[1])
const canonicalPatterns = routePaths(canonicalApp).filter(pattern => pattern !== '*')
const premiumPatterns = new Set([
  ...routePaths(premiumApp).filter(pattern => pattern !== '*'),
  ...Object.values(BESPOKE),
  '/hero-lab',
  '/scrub',
  '/hero-scrub',
  ...Object.keys(partners).map(slug => `/${slug}`),
])

function patternRegex(pattern) {
  if (pattern.endsWith('/*')) return new RegExp(`^${pattern.slice(0, -2).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:/.*)?$`)
  const escaped = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/:[a-zA-Z0-9_]+/g, '[^/]+')
  return new RegExp(`^${escaped}$`)
}

function covered(pathname) {
  return [...premiumPatterns].some(pattern => patternRegex(pattern).test(pathname))
}

function sample(pattern) {
  return pattern
    .replace(':num', '1')
    .replace(':slug', 'kulisi')
    .replace(':id', 'aspect-picker')
}

// The dictionary's pages (a word page per plain spelling, an English page per
// English word) are built from the index the site itself reads, so the route
// count below is exact and moves only when the data does.
const dictionary = loadDictionaryIndex(root)
const dictionaryPaths = new Set([...dictionary.pages, ...dictionary.english].map(page => page.path))
// 2026-11-26: 219 = 217 plus the /drill/ pages for sentence-lab and pointing-scene, which the catalogue now names.
// 2026-12-12: 220 = 219 plus /dictionary/english, the English A to Z (plan 2026-12-12-english-answer-pages).
// 2026-12-22: 223 = 220 plus /contact, /privacy and /terms (plan 2026-12-21-site-trust).
// 2026-12-30: 225 = 223 plus the partner link in both forms, /kulisi and /r/kulisi.
const NON_DICTIONARY_ROUTES = 225
// The render test below renders every non-dictionary route and a fixed sample
// of the dictionary's pages: every 15th word page and every 30th English page,
// in index order (about 46 and 28), so the sample is the same on every run.
const WORD_PAGE_STEP = 15
const ENGLISH_PAGE_STEP = 30
const sampledDictionaryPaths = new Set([
  ...dictionary.pages.filter((_, at) => at % WORD_PAGE_STEP === 0),
  ...dictionary.english.filter((_, at) => at % ENGLISH_PAGE_STEP === 0),
].map(page => page.path))

function distRoutes() {
  const dist = path.join(root, 'dist')
  assert.ok(fs.existsSync(dist), 'production build must run before the release-route test')
  const routes = []
  const walk = directory => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name)
      if (entry.isDirectory()) walk(file)
      else if (entry.name === 'index.html') {
        const relative = path.relative(dist, directory).split(path.sep).join('/')
        routes.push(relative ? `/${relative}` : '/')
      }
    }
  }
  walk(dist)
  return routes.sort()
}

function renderRoute(App, pathname) {
  return new Promise((resolve, reject) => {
    const errors = []
    let html = ''
    let settled = false
    const output = new PassThrough()
    output.setEncoding('utf8')
    output.on('data', chunk => { html += chunk })
    output.on('error', reject)
    output.on('end', () => {
      settled = true
      clearTimeout(timeout)
      if (errors.length) reject(errors[0])
      else resolve(html)
    })
    const stream = renderToPipeableStream(
      React.createElement(MemoryRouter, { initialEntries: [pathname] }, React.createElement(App)),
      {
        onAllReady() { stream.pipe(output) },
        onShellError(error) { reject(error) },
        onError(error) { errors.push(error) },
      },
    )
    const timeout = setTimeout(() => {
      if (!settled) {
        stream.abort()
        reject(new Error(`SSR timed out for ${pathname}`))
      }
    }, 10_000)
  })
}

test('premium routes mechanically cover every clean production route and prerender path', () => {
  const missingCanonical = canonicalPatterns.map(sample).filter(pathname => !covered(pathname))
  assert.deepEqual(missingCanonical, [], `clean production routes missing from premium router: ${missingCanonical.join(', ')}`)

  const generated = distRoutes()
  assert.equal(
    generated.length,
    NON_DICTIONARY_ROUTES + dictionary.pages.length + dictionary.english.length,
    `current production build generated the ${NON_DICTIONARY_ROUTES} site routes (213 plus /games, the three game pages, the sentence-lab and pointing-scene drill pages, the English A to Z, the contact, privacy and terms pages, and the partner link in both forms) plus ${dictionary.pages.length} dictionary word pages and ${dictionary.english.length} English pages`,
  )
  assert.equal(generated.filter(pathname => dictionaryPaths.has(pathname)).length, dictionaryPaths.size, 'every dictionary page in the index was generated')
  assert.ok(dictionary.pages.length > 0 && dictionary.english.length > 0, 'the dictionary index is not empty')
  const missingGenerated = generated.filter(pathname => !covered(pathname))
  assert.deepEqual(missingGenerated, [], `prerender routes missing from premium router: ${missingGenerated.join(', ')}`)

  for (const route of Object.values(BESPOKE)) assert.equal(covered(route), true, `bespoke route retained: ${route}`)
  for (const route of ['/reciprocity', '/emotional-article', '/definiteness-flip', '/start-here', '/membership']) {
    assert.equal(covered(route), true, `legacy redirect retained: ${route}`)
  }

  assert.equal(canonicalPatterns.includes('/community'), false, 'community was never an active clean production route')
  assert.equal(canonicalPatterns.includes('/changelog'), false, 'changelog was never an active clean production route')
  assert.equal(Object.hasOwn(STATIC_META, '/community'), false)
  assert.equal(Object.hasOwn(STATIC_META, '/changelog'), false)
  assert.equal(generated.includes('/community'), false)
  assert.equal(generated.includes('/changelog'), false)
})

test('a partner link has a real page with its own share address, and stays out of search', () => {
  const sitemap = source('dist/sitemap.xml')
  for (const pathname of Object.keys(partners).flatMap(slug => [`/${slug}`, `/r/${slug}`])) {
    const html = source(`dist${pathname}/index.html`)
    assert.ok(html.includes(`<meta property="og:url" content="https://leafakatonga.org${pathname}" />`), pathname)
    assert.ok(html.includes('content="noindex, follow"'), pathname)
    assert.ok(html.includes('property="og:image"'), pathname)
    assert.ok(!sitemap.includes(`https://leafakatonga.org${pathname}<`), pathname)
  }
})

test('the actual premium App renders every generated route without the NotBuilt fallback', async () => {
  const server = await createServer({
    root,
    configFile: path.join(root, 'vite.config.js'),
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'silent',
  })
  try {
    const { default: App } = await server.ssrLoadModule('/src/premium/App.jsx')
    const baseRoutes = [...distRoutes().filter(pathname => !dictionaryPaths.has(pathname) || sampledDictionaryPaths.has(pathname)), ...canonicalPatterns.map(sample)]
    assert.ok([...sampledDictionaryPaths].filter(pathname => pathname.startsWith('/dictionary/english/')).length >= 20, 'the sample holds at least 20 English pages')
    assert.ok([...sampledDictionaryPaths].filter(pathname => !pathname.startsWith('/dictionary/english/')).length >= 40, 'the sample holds at least 40 word pages')
    const routes = [...new Set(baseRoutes.flatMap(route => route === '/' ? [route] : [route, `${route}/`]))].sort()
    for (const pathname of routes) {
      const html = await renderRoute(App, pathname)
      assert.ok(html.length > 200, `${pathname} produces a nonempty application shell`)
      assert.doesNotMatch(html, /class="wr-missing|Page not found/, `${pathname} does not fall through to NotBuilt`)
      assert.doesNotMatch(html, /premium-reference-missing|Topic not found/, `${pathname} does not lose a resource article`)
      const noticeMode = previewNoticeMode(pathname, Object.values(BESPOKE))
      if (noticeMode) {
        assert.equal((html.match(/id="membership-notice-title"/g) || []).length, 1, `${pathname} shows one preview notice`)
        assert.ok(html.includes(FREE_PREVIEW_AUDIO_NOTICE), `${pathname} retains the exact approved audio/lifetime message`)
        assert.match(html, /including sentences and exercises/)
        assert.match(html, /https:\/\/buymeacoffee\.com\/leafakatonga\/e\/549116/)
        assert.match(html, /US\$35/)
        assert.match(html, /Already promised lifetime access/)
        const notice = html.match(/<aside class="membership-notice"[\s\S]*?<\/aside>/)?.[0]
        assert.ok(notice, `${pathname} renders accessible notice`)
        assert.doesNotMatch(notice, /per year|annual|\/yr/i, 'lifetime access never becomes annual pricing')
        if (noticeMode === 'dictionary') assert.match(notice, /Free dictionary[\s\S]*Dictionary search and definitions stay free/)
        else assert.match(notice, /Free preview[\s\S]*All 52 lessons open/)
        if (/^\/lessons\/\d+\/?$/.test(pathname)) assert.ok(html.indexOf('membership-notice-title') < html.search(/class="ls-hero[" ]/), 'notice appears before lesson content')
      } else {
        assert.equal((html.match(/id="membership-notice-title"/g) || []).length, 0, `${pathname} stays outside notice scope`)
      }
    }

    const control = await renderRoute(App, '/route-parity-negative-control')
    assert.match(control, /class="wr-missing|Page not found/, 'negative control proves the fallback assertion can fail')
    assert.doesNotMatch(control, /membership-notice-title/)
  } finally {
    await server.close()
  }
})
