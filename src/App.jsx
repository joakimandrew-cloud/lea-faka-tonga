import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom'
import { useThemeEffect } from './lib/use-theme'
import { ChapterProvider } from './contexts/ChapterProvider'
import Layout from './components/Layout'
import Landing from './pages/Landing'
import Offer from './pages/Offer'
import GrandmotherQuiz from './pages/GrandmotherQuiz'
import Keepers from './pages/Keepers'
import ChapterBrowser from './pages/ChapterBrowser'
import ChapterPractice from './pages/ChapterPractice'
import FlipCards from './pages/FlipCards'
import ReferenceCharts from './pages/ReferenceCharts'
import TerminalBuilder from './pages/TerminalBuilder'
import SentenceBuilder from './pages/SentenceBuilder'
import TenseSwapper from './pages/TenseSwapper'
import FirstWordQuiz from './pages/FirstWordQuiz'
import PossessiveSorter from './pages/PossessiveSorter'
import AdjectiveFlip from './pages/AdjectiveFlip'
import SkeletonFiller from './pages/SkeletonFiller'
import ClusivityCorner from './pages/ClusivityCorner'
import FakaSorter from './pages/FakaSorter'
import QuizIndex from './pages/QuizIndex'
import QuizPlay from './pages/QuizPlay'
import CleftBuilder from './pages/CleftBuilder'
import AccentPlacementPicker from './pages/AccentPlacementPicker'
import VerbalNounConverter from './pages/VerbalNounConverter'
import DrillsMenu from './pages/DrillsMenu'
import DrillPage from './pages/DrillPage'
import Topics from './pages/Topics'
import Alphabet from './pages/Alphabet'
import TenseMarkers from './pages/TenseMarkers'
import Greetings from './pages/Greetings'
import Questions from './pages/Questions'
import WordOrder from './pages/WordOrder'
import Negation from './pages/Negation'
import Possessives from './pages/Possessives'
import KoSentences from './pages/KoSentences'
import ReportIssue from './pages/ReportIssue'
import PartnerRedirect from './pages/PartnerRedirect'
import HeroLab from './pages/HeroLab'
import ScrubHub from './pages/ScrubHub'
import NotFound from './pages/NotFound'
import RouteChrome from './components/RouteChrome'

// The course unit is a "Lesson" in the UI and the URL (2026-06-22). Old
// /chapters/:num links are kept alive as permanent redirects to /lessons/:num
// so nothing a visitor saved or shared ever 404s. React Router does not
// substitute :num into <Navigate to>, so this reads the param itself.
function ChapterRedirect() {
  const { num } = useParams()
  return <Navigate to={`/lessons/${num}`} replace />
}

export default function App() {
  // UX-03: the saved theme is applied here, above the router, so the routes
  // that render outside <Layout /> respect it too. It used to run inside the
  // layout, which left /lessons white for a reader in dark mode.
  useThemeEffect()

  return (
    <ChapterProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <RouteChrome />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/support" element={<Offer />} />
          <Route path="/quiz" element={<GrandmotherQuiz />} />
          <Route path="/keepers" element={<Keepers />} />
          <Route path="/report" element={<ReportIssue />} />
          {/* Partner (affiliate) links. Ships UNLINKED: no nav, no footer, and
              nothing points at it from the site. The slug is looked up in
              src/data/partners.json, the click is counted, and the visitor is
              forwarded to that partner's destination. An unknown slug goes to
              the homepage rather than a 404, so a mistyped link in a
              promoter's post never dead-ends. */}
          <Route path="/r/:slug" element={<PartnerRedirect />} />
          {/* Hidden prototype for the Home Hero Review — not linked from any nav. */}
          <Route path="/hero-lab" element={<HeroLab />} />
          {/* Hidden animation scrubber (view + live-edit any registered animation),
              not linked. /hero-scrub kept as an alias so older links still work. */}
          <Route path="/scrub" element={<ScrubHub />} />
          <Route path="/hero-scrub" element={<ScrubHub />} />
          <Route path="/lessons" element={<ChapterBrowser />} />
          {/* Course unit is a "Lesson" in the URL since 2026-06-22; the old
              /chapters/* paths stay as permanent redirects so saved and shared
              links never break. Internal IDs (data keys, filenames) stay "chapter". */}
          <Route path="/chapters" element={<Navigate to="/lessons" replace />} />
          <Route path="/chapters/:num" element={<ChapterRedirect />} />
          <Route element={<Layout />}>
            <Route path="/lessons/:num" element={<ChapterPractice />} />
            <Route path="/cards" element={<FlipCards />} />
            <Route path="/charts" element={<ReferenceCharts />} />
            <Route path="/terminal-build" element={<TerminalBuilder />} />
            <Route path="/sentence-builder" element={<SentenceBuilder />} />
            <Route path="/tense-swap" element={<TenseSwapper />} />
            <Route path="/first-word" element={<FirstWordQuiz />} />
            <Route path="/possessive-sort" element={<PossessiveSorter />} />
            <Route path="/adjective-flip" element={<AdjectiveFlip />} />
            <Route path="/skeleton-filler" element={<SkeletonFiller />} />
            <Route path="/clusivity" element={<ClusivityCorner />} />
            <Route path="/faka-sort" element={<FakaSorter />} />
            {/* Standalone topic pages. Each teaches one searched-for question
                in full and hands the reader into the lesson that drills it;
                prerendered with their own content like the lesson pages.
                /topics is their hub, and the only one of these in the header
                nav; the list they all share is src/lib/topic-pages.js. */}
            <Route path="/topics" element={<Topics />} />
            <Route path="/alphabet" element={<Alphabet />} />
            <Route path="/greetings" element={<Greetings />} />
            <Route path="/questions" element={<Questions />} />
            <Route path="/grammar/tense-markers" element={<TenseMarkers />} />
            <Route path="/grammar/word-order" element={<WordOrder />} />
            <Route path="/grammar/negation" element={<Negation />} />
            <Route path="/grammar/possessives" element={<Possessives />} />
            <Route path="/grammar/ko-sentences" element={<KoSentences />} />
            <Route path="/quizzes" element={<QuizIndex />} />
            <Route path="/quizzes/:num" element={<QuizPlay />} />
            <Route path="/cleft-builder" element={<CleftBuilder />} />
            <Route path="/accent-placement" element={<AccentPlacementPicker />} />
            <Route path="/verbal-noun" element={<VerbalNounConverter />} />
            {/* Drills demoted to chapter-only lose their bespoke pages;
                redirect old deep links to the generic route. The legacy
                slot-engine builders (/build, /open-build, /guided) were
                deleted outright 2026-06-13 (exercise-overwhelm review X05) —
                /sentence-builder supersedes them; /terminal-build remains
                as the engine fallback. */}
            <Route path="/reciprocity" element={<Navigate to="/drill/reciprocity-picker" replace />} />
            <Route path="/emotional-article" element={<Navigate to="/drill/emotional-article-matrix" replace />} />
            <Route path="/definiteness-flip" element={<Navigate to="/drill/definiteness-flip" replace />} />
            <Route path="/drills" element={<DrillsMenu />} />
            <Route path="/drill/:id" element={<DrillPage />} />
            {/* Unknown URL → friendly in-app 404 (site-analysis fix #6). */}
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ChapterProvider>
  )
}
