import { Component, lazy, Suspense, useEffect, useRef } from 'react'
import { Navigate, Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence, motion as Motion } from 'motion/react'
import { Header, Footer } from './components/Chrome.jsx'
import RouteChrome from '@app/components/RouteChrome.jsx'
import Home from './pages/Home.jsx'
import NotBuilt from './pages/NotBuilt.jsx'
import LoadFailure from './components/LoadFailure.jsx'
import { BESPOKE } from '@app/lib/drill-routes.js'
import { previewNoticeMode } from './lib/membership-offer.js'
import { currentSection } from './lib/renamed-sections.js'
import partners from '@app/data/partners.json'

// Each inner page loads with its own data, so the homepage stays light.
const Lessons = lazy(() => import('./pages/Lessons.jsx'))
const Lesson = lazy(() => import('./pages/Lesson.jsx'))
const Quiz = lazy(() => import('./pages/Quiz.jsx'))
const Quizzes = lazy(() => import('./pages/Quizzes.jsx'))
const TenseSwap = lazy(() => import('./pages/TenseSwap.jsx'))
const Cards = lazy(() => import('./pages/Cards.jsx'))
const Drills = lazy(() => import('./pages/Drills.jsx'))
const Games = lazy(() => import('./pages/Games.jsx'))
const SourceDrill = lazy(() => import('./pages/SourceDrill.jsx'))
const SourceBuilder = lazy(() => import('./pages/SourceBuilder.jsx'))
const Reference = lazy(() => import('./pages/Reference.jsx'))
const Topics = lazy(() => import('./pages/Topics.jsx'))
const TopicArticle = lazy(() => import('./pages/TopicArticle.jsx'))
const Help = lazy(() => import('./pages/Help.jsx'))
const Dictionary = lazy(() => import('./pages/Dictionary.jsx'))
// A page for every word and for every English headword (plan 2026-11-18-dictionary-search-and-word-pages).
const DictionaryWord = lazy(() => import('./pages/DictionaryWord.jsx'))
const DictionaryEnglish = lazy(() => import('./pages/DictionaryEnglish.jsx'))
// The English A to Z (plan 2026-12-12-english-answer-pages).
const DictionaryEnglishIndex = lazy(() => import('./pages/DictionaryEnglishIndex.jsx'))
const WordLists = lazy(() => import('./pages/WordLists.jsx'))
const Information = lazy(() => import('./pages/Information.jsx'))
const ReportIssue = lazy(() => import('./pages/ReportIssue.jsx'))
const Keepers = lazy(() => import('./pages/Keepers.jsx'))
const GrandmotherQuiz = lazy(() => import('./pages/GrandmotherQuiz.jsx'))
// /support is the premium membership page; the old app's Offer.jsx redirect is no longer routed here.
const Membership = lazy(() => import('./pages/Membership.jsx'))
const PartnerRedirect = lazy(() => import('@app/pages/PartnerRedirect.jsx'))
// Word Balloons, the first word game (plan 2026-10-26-word-rain-game; code folders keep the name word-rain).
const WordRain = lazy(() => import('./pages/WordRain.jsx'))
// Sentence Tiles, the second game (plan 2026-10-26-games-section).
const SentenceTiles = lazy(() => import('./pages/SentenceTiles.jsx'))
// Sentence Lock, the bike-lock sentence game (plan 2026-10-27-sentence-lock-game).
const SentenceLock = lazy(() => import('./pages/SentenceLock.jsx'))
// The animation scrubber and the /__proto lesson route are test-build tools. A production build
// (no LFT_TEST_BUILD) folds __TEST_BUILD__ to false and drops these imports, so /scrub stays
// redirected as it was and nothing new is public (plan 2026-11-05-lesson-page-simplify).
const ScrubPage = __TEST_BUILD__ ? lazy(() => import('./pages/ScrubPage.jsx')) : null

const BESPOKE_DRILL_ROUTES = Object.entries(BESPOKE).filter(([id]) => id !== 'terminal-builder')

class PageErrorBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? <LoadFailure /> : this.props.children }
}

function Page({ children, still = false }) {
  const pageRef = useRef(null)
  const loc = useLocation()
  const mountedPath = useRef(loc.pathname)
  useEffect(() => {
    // Lazy routes and lesson Markdown may arrive after the browser's initial
    // hash jump. An exiting page must not consume the next page's anchor.
    if (!loc.hash || mountedPath.current !== loc.pathname) return
    let anchor
    try { anchor = decodeURIComponent(loc.hash.slice(1)) } catch { return }
    anchor = currentSection(/^\/lessons\/(\d+)/.exec(loc.pathname)?.[1], anchor)
    const root = pageRef.current
    let frame
    let cancelled = false
    const scroll = () => {
      const target = root.id === anchor ? root : [...root.querySelectorAll('[id]')].find(node => node.id === anchor)
      if (!target) return false
      document.fonts.ready.then(() => {
        if (!cancelled) frame = requestAnimationFrame(() => target.scrollIntoView({ block: 'start', behavior: 'instant' }))
      })
      return true
    }
    if (scroll()) return () => { cancelled = true; cancelAnimationFrame(frame) }
    const observer = new MutationObserver(() => { if (scroll()) observer.disconnect() })
    observer.observe(root, { childList: true, subtree: true })
    const timeout = setTimeout(() => observer.disconnect(), 10000)
    return () => { cancelled = true; observer.disconnect(); clearTimeout(timeout); cancelAnimationFrame(frame) }
  }, [loc.pathname, loc.hash])
  return (
    <Motion.main
      id="main"
      className={loc.pathname === '/' ? undefined : 'wr-inner'}
      ref={pageRef}
      initial={still ? false : { opacity: 0, y: 14 }}
      animate={still ? undefined : { opacity: 1, y: 0 }}
      exit={still ? undefined : { opacity: 0, y: -8 }}
      transition={{ duration: .45, ease: [.16, 1, .3, 1] }}
    >
      <PageErrorBoundary><Suspense fallback={<div className="wrap route-loading" role="status">Loading…</div>}>{children}</Suspense></PageErrorBoundary>
    </Motion.main>
  )
}

export default function App() {
  const loc = useLocation()
  useEffect(() => { if (!loc.hash) window.scrollTo({ top: 0, behavior: 'instant' }) }, [loc.pathname, loc.hash])
  const proto = __TEST_BUILD__ && /^\/__proto\/lesson\/\d+/.test(loc.pathname)
  const reading = proto || /^\/lessons\/\d+/.test(loc.pathname)
  const focus = /^\/(quizzes|drill)\//.test(loc.pathname) || ['/cards', '/games/word-balloons', '/games/sentence-tiles', '/games/sentence-lock', '/sentence-builder', '/terminal-build', ...BESPOKE_DRILL_ROUTES.map(([, path]) => path)].includes(loc.pathname)

  return (
    <>
      <Header progress={reading} noticeMode={proto ? 'course' : previewNoticeMode(loc.pathname, Object.values(BESPOKE))} />
      <RouteChrome />
      <AnimatePresence mode="wait">
        <Routes location={loc} key={loc.pathname}>
          <Route path="/" element={<Page><Home /></Page>} />
          <Route path="/lessons" element={<Page><Lessons /></Page>} />
          <Route path="/lessons/:num" element={<Page still><Lesson /></Page>} />
          {__TEST_BUILD__ && <Route path="/__proto/lesson/:num" element={<Page still><Lesson /></Page>} />}
          <Route path="/chapters" element={<LegacyRedirect to="/lessons" />} />
          <Route path="/chapters/:num" element={<LegacyLessonRedirect />} />
          <Route path="/quizzes" element={<Page><Quizzes /></Page>} />
          <Route path="/quizzes/:num" element={<Page><Quiz /></Page>} />
          <Route path="/drills" element={<Page><Drills /></Page>} />
          <Route path="/drill/tense-swap" element={<Page><TenseSwap /></Page>} />
          <Route path="/drill/:id" element={<Page><SourceDrill /></Page>} />
          {BESPOKE_DRILL_ROUTES.map(([id, path]) => (
            <Route key={path} path={path} element={<Page><SourceDrill bespokeId={id} /></Page>} />
          ))}
          <Route path="/sentence-builder" element={<Page><SourceBuilder mode="sentence" /></Page>} />
          <Route path="/terminal-build" element={<Page><SourceBuilder mode="terminal" /></Page>} />
          <Route path="/cards" element={<Page><Cards /></Page>} />
          <Route path="/games" element={<Page><Games /></Page>} />
          <Route path="/games/word-balloons" element={<Page><WordRain /></Page>} />
          <Route path="/games/sentence-tiles" element={<Page><SentenceTiles /></Page>} />
          <Route path="/games/sentence-lock" element={<Page><SentenceLock /></Page>} />
          <Route path="/charts" element={<Page><Reference /></Page>} />
          <Route path="/topics" element={<Page><Topics /></Page>} />
          <Route path="/alphabet" element={<Page><TopicArticle /></Page>} />
          <Route path="/greetings" element={<Page><TopicArticle /></Page>} />
          <Route path="/questions" element={<Page><TopicArticle /></Page>} />
          <Route path="/grammar/*" element={<Page><TopicArticle /></Page>} />
          <Route path="/dictionary" element={<Page><Dictionary /></Page>} />
          <Route path="/dictionary/taetotonu" element={<LegacyRedirect to="/dictionary/tae-totonu" />} />
          <Route path="/dictionary/taeaonga" element={<LegacyRedirect to="/dictionary/tae-aonga" />} />
          <Route path="/dictionary/english/fight" element={<LegacyRedirect to="/dictionary/fuhu" />} />
          <Route path="/dictionary/english/miserable" element={<LegacyRedirect to="/dictionary/fakaofa" />} />
          <Route path="/dictionary/english/wretched" element={<LegacyRedirect to="/dictionary/fakaofa" />} />
          <Route path="/dictionary/english/eager" element={<LegacyRedirect to="/dictionary/loto-lahi" />} />
          <Route path="/dictionary/english/one-says" element={<LegacyRedirect to="/dictionary/oku-pehe" />} />
          <Route path="/dictionary/english/not-too" element={<LegacyRedirect to="/dictionary" />} />
          <Route path="/dictionary/loko" element={<LegacyRedirect to="/dictionary" />} />
          <Route path="/dictionary/english" element={<Page><DictionaryEnglishIndex /></Page>} />
          <Route path="/dictionary/english/:slug" element={<Page><DictionaryEnglish /></Page>} />
          <Route path="/dictionary/:slug" element={<Page><DictionaryWord /></Page>} />
          <Route path="/word-lists" element={<Page><WordLists /></Page>} />
          <Route path="/help" element={<Page><Help /></Page>} />
          {/* /start-here was retired on 2026-11-19; anyone who kept the address starts at Lesson 1. */}
          <Route path="/start-here" element={<LegacyRedirect to="/lessons/1" />} />
          {/* The membership page is /support; /membership is the address people guess. */}
          <Route path="/membership" element={<LegacyRedirect to="/support" />} />
          <Route path="/privacy" element={<Page><Information /></Page>} />
          <Route path="/contact" element={<Page><Information /></Page>} />
          <Route path="/terms" element={<Page><Information /></Page>} />
          <Route path="/report" element={<Page><ReportIssue /></Page>} />
          <Route path="/support" element={<Page><Membership /></Page>} />
          <Route path="/keepers" element={<Page><Keepers /></Page>} />
          <Route path="/quiz" element={<Page><GrandmotherQuiz /></Page>} />
          <Route path="/r/:slug" element={<Page><PartnerRedirect /></Page>} />
          {/* The short form of each partner's link, for example /kulisi. */}
          {Object.keys(partners).map(slug => <Route key={slug} path={`/${slug}`} element={<Page><PartnerRedirect partnerSlug={slug} /></Page>} />)}
          <Route path="/reciprocity" element={<LegacyRedirect to="/drill/reciprocity-picker" />} />
          <Route path="/emotional-article" element={<LegacyRedirect to="/drill/emotional-article-matrix" />} />
          <Route path="/definiteness-flip" element={<LegacyRedirect to="/drill/definiteness-flip" />} />
          {__TEST_BUILD__
            ? <Route path="/scrub" element={<Page still><ScrubPage /></Page>} />
            : <Route path="/scrub" element={<Navigate to="/" replace />} />}
          {['/hero-lab', '/hero-scrub'].map(path => <Route key={path} path={path} element={<Navigate to="/" replace />} />)}
          <Route path="*" element={<Page><NotBuilt /></Page>} />
        </Routes>
      </AnimatePresence>
      {!focus && <Footer />}
    </>
  )
}

function LegacyLessonRedirect() {
  const loc = useLocation()
  return <Navigate to={`${loc.pathname.replace(/^\/chapters/, '/lessons')}${loc.search}${loc.hash}`} replace />
}

function LegacyRedirect({ to }) {
  const loc = useLocation()
  return <Navigate to={`${to}${loc.search}${loc.hash}`} replace />
}
