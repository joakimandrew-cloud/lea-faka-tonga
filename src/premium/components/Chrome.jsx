import { countPdfTap, countEpubTap, countStartTap } from '../lib/course-events.js'
import EntryMotif from './EntryMotif.jsx'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion as Motion, useScroll, useSpring } from 'motion/react'
import LogoMark from '@app/components/LogoMark.jsx'
import { supportUrl } from '@app/lib/partner-link.js'
import HomePatternBand from './HomePatternBand.jsx'
import MembershipNotice from './MembershipNotice.jsx'
import { leaveFromTop, useResume } from '../lib/resume.js'
import { REFERENCE_LINKS } from '@app/seo/learning-paths.js'

const NAV = [
  { to: '/lessons', label: 'Lessons' },
  { to: '/drills', label: 'Drills' },
  { to: '/games', label: 'Games' },
  { to: '/quizzes', label: 'Quizzes' },
  { to: '/cards', label: 'Flip cards' },
  { to: '/dictionary', label: 'Dictionary' },
  { to: '/topics', label: 'Reference' },
  { to: '/support', label: 'Membership' },
]

export const PDF_URL = '/downloads/Lea-Faka-Tonga.pdf'
export const EPUB_URL = '/downloads/Lea-Faka-Tonga.epub'

export function Wordmark({ compact = false }) {
  return (
    <Link to="/" className={`wm ${compact ? 'is-compact' : ''}`} aria-label="Lea Faka-Tonga, home">
      <LogoMark className="wm-mark" />
      <span className="wm-text">Lea Faka-Tonga</span>
    </Link>
  )
}

export function Header({ progress = false, noticeMode = null }) {
  const [menuPath, setMenuPath] = useState(null)
  const [hidden, setHidden] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const loc = useLocation()
  const open = menuPath === loc.pathname
  const menuRef = useRef(null)
  const headerRef = useRef(null)
  const toggleRef = useRef(null)
  const { scrollYProgress } = useScroll()
  const bar = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: .3 })

  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      setScrolled(y > 8)
      // Lesson page: the site header stays away until the top of the page, so a small
      // scroll back up no longer adds to the chrome (Direction.md, E01). Other routes unchanged.
      const stays = /^\/(?:__proto\/)?lessons?\/\d+/.test(window.location.pathname)
      if (!open && !headerRef.current?.contains(document.activeElement)) {
        setHidden(stays ? y > 240 : y > 240 && y > last + 2 ? true : y < last - 2 ? false : hidden)
      }
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [open, hidden])

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    const onKey = (e) => {
      // A drill's page-level shortcuts must not answer behind the open menu.
      // Native link/button activation still runs because default is preserved.
      e.stopPropagation()
      if (e.key === 'Escape') {
        setMenuPath(null)
        toggleRef.current?.focus()
      }
      if (e.key !== 'Tab') return
      const controls = [...menuRef.current.querySelectorAll('a[href], button:not(:disabled), summary, [tabindex="0"]')]
        .filter(node => node.getClientRects().length > 0 && !node.closest('[inert]'))
      const first = controls[0]
      const last = controls.at(-1)
      const outside = !menuRef.current.contains(document.activeElement)
      if ((e.shiftKey && document.activeElement === first) || (!e.shiftKey && document.activeElement === last) || outside) {
        e.preventDefault()
        ;(e.shiftKey ? last : first)?.focus()
      }
    }
    const desktop = window.matchMedia('(min-width: 881px)')
    const onResize = () => { if (desktop.matches) setMenuPath(null) }
    window.addEventListener('keydown', onKey, true)
    desktop.addEventListener('change', onResize)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      desktop.removeEventListener('change', onResize)
      document.documentElement.style.overflow = previousOverflow
    }
  }, [open])

  // Sticky bars below the header read this to slide up when it hides.
  useEffect(() => {
    document.documentElement.dataset.hdr = hidden ? 'hidden' : 'shown'
  }, [hidden])

  useEffect(() => {
    const root = document.documentElement
    if (!noticeMode) {
      delete root.dataset.previewNotice
      for (const name of ['--hdr-h', '--hdr-top', '--notice-h', '--notice-viewport-h']) root.style.removeProperty(name)
      return
    }
    root.dataset.previewNotice = noticeMode
    const header = headerRef.current
    const notice = menuRef.current.querySelector('.membership-notice')
    const measure = () => {
      const compact = getComputedStyle(header).position === 'absolute'
      const headerHeight = header.offsetHeight
      const noticeHeight = notice.offsetHeight
      const zoom = (Number.parseFloat(getComputedStyle(root).zoom) || 1) * (Number.parseFloat(getComputedStyle(document.body).zoom) || 1)
      root.style.setProperty('--hdr-h', `${headerHeight}px`)
      root.style.setProperty('--notice-h', `${noticeHeight}px`)
      root.style.setProperty('--hdr-top', `${noticeHeight + (!hidden && !compact ? headerHeight : 0)}px`)
      root.style.setProperty('--notice-viewport-h', `${(window.visualViewport?.height ?? innerHeight) / zoom}px`)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(header)
    observer.observe(notice)
    window.addEventListener('resize', measure)
    window.visualViewport?.addEventListener('resize', measure)
    measure()
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
      window.visualViewport?.removeEventListener('resize', measure)
      delete root.dataset.previewNotice
      for (const name of ['--hdr-h', '--hdr-top', '--notice-h', '--notice-viewport-h']) root.style.removeProperty(name)
    }
  }, [hidden, noticeMode, loc.pathname])

  const resume = useResume()
  const onResume = event => {
    if (resume.kind === 'start' || resume.kind === 'next') countStartTap()
    leaveFromTop(event)
  }
  const compactNotice = scrolled && /^\/(lessons|quizzes|dictionary)(?:\/|$)/.test(loc.pathname)
  const hideCta = /^\/(lessons\/\d+|__proto\/lesson\/\d+|quizzes|drill)/.test(loc.pathname)
  const toggleMenu = () => {
    if (!open) setHidden(false)
    setMenuPath(open ? null : loc.pathname)
  }

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <div className={`navigation-shell${noticeMode ? ' has-notice' : ''}${hidden ? ' is-hidden' : ''}`} ref={menuRef} role={open ? 'dialog' : undefined} aria-modal={open ? true : undefined} aria-label={open ? 'Site menu' : undefined} onFocusCapture={event => {
        if (headerRef.current?.contains(event.target)) setHidden(false)
      }} onClick={event => {
        if (open && event.target.closest('a')) setMenuPath(null)
      }}>
      <header ref={headerRef} className={`hdr ${hidden ? 'is-hidden' : ''} ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="hdr-in">
          <Wordmark />
          <nav className="hdr-nav" aria-label="Main">
            {NAV.map(n => (
              <NavLink key={n.to} to={n.to} className={({ isActive }) => `hdr-link ${isActive || (n.to === '/lessons' && (loc.pathname.startsWith('/lessons') || loc.pathname.startsWith('/__proto/lesson'))) || (n.to === '/drills' && loc.pathname.startsWith('/drill/')) || (n.to === '/games' && loc.pathname.startsWith('/games/')) || (n.to === '/quizzes' && loc.pathname.startsWith('/quizzes/')) || (n.to === '/topics' && /^\/(charts|alphabet|greetings|questions|grammar\/)/.test(loc.pathname)) ? 'is-active' : ''}`}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="hdr-cta">
            {!hideCta && <Link to={resume.to} className="btn btn-primary btn-sm" onClick={onResume}>{resume.label}</Link>}
            <button ref={toggleRef} className="hdr-burger" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="site-menu" onClick={toggleMenu}>
              <span /><span />
            </button>
          </div>
        </div>
        {progress && <Motion.div className="hdr-progress" style={{ scaleX: bar }} />}
      </header>
      {noticeMode && <MembershipNotice key={loc.pathname} mode={noticeMode} menuOpen={open} compact={compactNotice} />}

      <AnimatePresence>
        {open && (
          <Motion.div
            id="site-menu"
            className="sheet band grain"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: .55, ease: [.76, 0, .24, 1] }}
          >
            <nav className="sheet-nav" aria-label="Menu">
              {[{ to: '/', label: 'Home' }, ...NAV].map((n, i) => (
                <Motion.div key={n.to} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: .18 + i * .05, duration: .6, ease: [.16, 1, .3, 1] }}>
                  <Link to={n.to} className="sheet-link display">{n.label}</Link>
                </Motion.div>
              ))}
            </nav>
            <div className="sheet-foot">
              <Link to={resume.to} className="btn btn-primary" onClick={onResume}>{resume.kind === 'start' ? "Start Lesson 1, it's free" : resume.label} <EntryMotif size={20} /></Link>
              <a href={PDF_URL} onClick={countPdfTap} className="btn btn-ghost">Download the book (PDF)</a>
            </div>
          </Motion.div>
        )}
      </AnimatePresence>
      </div>
    </>
  )
}

export function Footer() {
  const compact = useLocation().pathname === '/'
  return (
    <footer className={`ftr band grain${compact ? ' ftr--compact' : ''}`}>
      <HomePatternBand className="ftr-band" />
      <div className="wrap ftr-grid">
        <div className="ftr-brand">
          {compact ? <Wordmark /> : <>
            <div className="ftr-mark"><LogoMark /></div>
            <p className="ftr-big display">Learn Tongan.<br />One sentence<br />at a time.</p>
          </>}
        </div>
        <div className="ftr-col">
          <h2>Learn</h2>
          <Link to="/lessons">All 52 lessons</Link>
          <Link to="/lessons/1">Lesson 1</Link>
          <Link to="/drills">Drills</Link>
          <Link to="/games">Games</Link>
          <Link to="/quizzes">Quizzes</Link>
          <Link to="/cards">Flip cards</Link>
        </div>
        <div className="ftr-col">
          <h2>Reference</h2>
          {REFERENCE_LINKS.map(item => <Link key={item.to} to={item.to}>{item.label}</Link>)}
        </div>
        <div className="ftr-col">
          <h2>The book</h2>
          <a href={PDF_URL} onClick={countPdfTap}>Download PDF</a>
          <a href={EPUB_URL} onClick={countEpubTap}>Download EPUB</a>
          <span className="ftr-note">Free forever. Lifetime updates.</span>
        </div>
        <div className="ftr-col">
          <h2>Help it grow</h2>
          <Link to="/support">Lifetime membership, US$35</Link>
          <a href={supportUrl()}>Optional donation</a>
          <Link to="/report">Spot a mistake? Tell us</Link>
          <Link to="/help">Help and downloads</Link>
        </div>
      </div>
      <div className="wrap ftr-colophon">
        <nav className="ftr-info" aria-label="Contact and policies">
          <Link to="/contact">Contact</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
        </nav>
        <span>Lea Faka-Tonga · First Edition · 2026 · Corrected in the open</span>
        {/* Owner request, 2026-09-27: no farewell/sign-off in the footer. */}
      </div>
    </footer>
  )
}
