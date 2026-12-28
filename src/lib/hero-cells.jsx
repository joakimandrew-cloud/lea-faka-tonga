import { useState, useEffect, useRef } from 'react'
import { BASE, messageMsFor, PREVIEW_RATE } from './hero-data.jsx'
import '../styles/hero-lab.css'

/* =========================================================================
   hero-cells — the shared hero "story cell" engine used by BOTH the live
   homepage hero (Landing.jsx, Grammar+Dive) and the hidden /hero-lab tuning
   surface (HeroLab.jsx, the style selector). One source of truth so the two
   never drift.

   A cell fuses a MESSAGE (a small animation that teaches the point) with the
   matching live-app PREVIEW clip, and hands off message → preview per the
   chosen `style`. Grammar+Dive (the homepage's style) plays a real grammar
   micro-animation, then dives THROUGH it into the real app screen.

   Every Tongan token is verified against the project data (ika/moa/Sione). The
   grammar-style messages now DESCRIBE each feature in English (ReadSpec, SentenceSpec,
   QuizSpec, VocabSpec) rather than re-acting the real-app screen the beat dives into,
   so there is no fabricated Tongan in a message. Preview clips live in public/feat-*.
   ========================================================================= */

/* ---- mini-animations (beat 1) ----------------------------------------- */

// Wipe (Sentence): ʻOku kai ʻe Sione ʻa e ika ⇄ moa, English tracks it. Kept for
// the non-production "wipe" style only; Grammar+Dive now uses SentenceSpec (below).
const SENTENCE_OPTIONS = [{ to: 'ika', en: 'fish' }, { to: 'moa', en: 'chicken' }]

function SentenceAnim({ run }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (!run) return
    const t = setInterval(() => setI(p => (p + 1) % SENTENCE_OPTIONS.length), 1150)
    return () => clearInterval(t)
  }, [run])
  const o = SENTENCE_OPTIONS[i]
  return (
    <div className="hl-sent">
      <span className="hl-sent-to">ʻOku kai ʻe Sione ʻa e </span>
      <span className="hl-sent-word" key={o.to}>{o.to}</span>
      <span className="hl-sent-to">.</span>
      <div className="hl-sent-en">“Sione eats the <b key={o.en}>{o.en}</b>.”</div>
    </div>
  )
}

// Grammar (Sentence): DESCRIBE the Lab instead of acting out a swap (the real Lab
// clip plays a second later, so demonstrating one here just doubled up — same fix
// as the Quiz beat). Three "dials" name the parts you can change — tense, who,
// what — with English examples; the real Tongan only ever appears in the live clip
// below, so NO fabricated Tongan here. The dials + caption rise in on a stagger.
function SentenceSpec({ run }) {
  const dials = [
    { k: 'Tense', eg: 'ate · eats · will eat' },
    { k: 'Who', eg: 'I · you · he' },
    { k: 'What', eg: 'fish · bread · taro' },
  ]
  return (
    <div className="hl-sspec" key={run ? 'run' : 'idle'}>
      <div className="hl-sdials">
        {dials.map((d, i) => (
          <div className="hl-sdial" style={{ '--i': i }} key={d.k}>
            <span className="hl-sdial-key">{d.k}</span>
            <span className="hl-sdial-eg">{d.eg}</span>
          </div>
        ))}
      </div>
      <div className="hl-sdial-cap" style={{ '--i': 3 }}>Change any part: the English re-translates live.</div>
    </div>
  )
}

// Wipe + Grammar (Drills): wrong struck out with the reason, then right.
function DrillsAnim({ run }) {
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (!run) return
    const t1 = setTimeout(() => setStep(1), 700)
    const t2 = setTimeout(() => setStep(2), 1700)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [run])
  return (
    <div className="hl-drill">
      <div className="hl-drill-q">Which word means <i>fish</i>?</div>
      <div className="hl-chips">
        <span className={`hl-chip${step >= 1 ? ' wrong' : ''}`}>moa{step >= 1 && <span className="mark">✕</span>}</span>
        <span className={`hl-chip${step >= 2 ? ' right' : ''}`}>ika{step >= 2 && <span className="mark">✓</span>}</span>
      </div>
      <div className="hl-why">{step === 0 ? ' ' : step === 1 ? '“moa” is chicken, not fish…' : '“ika” is fish. That’s the one.'}</div>
    </div>
  )
}

// Grammar (Read): DESCRIBE what makes the lessons "explained" — the rule, the why, the examples —
// instead of re-animating the tense-marker table (owner 2026-06-22). The dive lands on that exact
// table AND the real plain-English explanation, so animating the markers here just doubled up
// (same fix as Quiz/Sentence/Vocab). English only — no fabricated Tongan. Tiles rise in on a stagger.
function ReadSpec({ run }) {
  const points = [
    { k: 'The rule', eg: 'stated plainly' },
    { k: 'The why', eg: 'in plain English' },
    { k: 'Examples', eg: 'see it in use' },
  ]
  return (
    <div className="hl-sspec" key={run ? 'run' : 'idle'}>
      <div className="hl-sdials">
        {points.map((d, i) => (
          <div className="hl-sdial" style={{ '--i': i }} key={d.k}>
            <span className="hl-sdial-key">{d.k}</span>
            <span className="hl-sdial-eg">{d.eg}</span>
          </div>
        ))}
      </div>
      <div className="hl-sdial-cap" style={{ '--i': 3 }}>The rule, the reason, real examples.</div>
    </div>
  )
}

// Grammar (Quiz): DESCRIBE the quiz instead of acting one out (the real quiz
// clip plays a second later, so simulating one here just doubled up). Three
// facts about what you get: a quiz per lesson, 10 questions, an explanation
// after every answer. Counts verified against quizzes/ and src/data/quizzes.json
// (52 lesson quizzes x 10 questions). The tiles rise in on a stagger.
function QuizSpec({ run }) {
  const stats = [
    { n: '52', lab: 'lesson quizzes' },
    { n: '10', lab: 'questions each' },
    { n: '✓', lab: 'every answer explained', check: true },
  ]
  return (
    <div className="hl-qspec" key={run ? 'run' : 'idle'}>
      {stats.map((s, i) => (
        <div className="hl-qstat" style={{ '--i': i }} key={s.lab}>
          <span className={`hl-qstat-num${s.check ? ' is-check' : ''}`}>{s.n}</span>
          <span className="hl-qstat-lab">{s.lab}</span>
        </div>
      ))}
    </div>
  )
}

// Grammar (Vocab): DESCRIBE the three ways to study a lesson's words instead of acting out
// a flip (the real-app clip plays the flipping a second later, so demonstrating one here
// just doubled up — same fix as the Quiz/Sentence beats). Three "ways" name the surfaces:
// a Table, the same list as Flip cards, and a dedicated Vocab section. English only — no
// fabricated Tongan. The ways + caption rise in on a stagger (reuses hl-sspec, like Sentence).
function VocabSpec({ run }) {
  const ways = [
    { k: 'Table', eg: 'see the list' },
    { k: 'Flip cards', eg: 'practice it' },
    { k: 'Vocab section', eg: 'words on their own' },
  ]
  return (
    <div className="hl-sspec" key={run ? 'run' : 'idle'}>
      <div className="hl-sdials">
        {ways.map((d, i) => (
          <div className="hl-sdial" style={{ '--i': i }} key={d.k}>
            <span className="hl-sdial-key">{d.k}</span>
            <span className="hl-sdial-eg">{d.eg}</span>
          </div>
        ))}
      </div>
      <div className="hl-sdial-cap" style={{ '--i': 3 }}>Every lesson’s words, learned your way.</div>
    </div>
  )
}

// Shared stand-in for Wipe's Read/Quiz/Vocab: a few content lines stroke in.
function RevealAnim({ run }) {
  return (
    <div className="hl-reveal" key={run ? 'run' : 'idle'}>
      <span /><span /><span /><span />
    </div>
  )
}

// Kinetic + Dive: the headline IS the animation. Each word rises in on a
// stagger; accent words get an extra flourish (expressive variant only).
function KineticHeadline({ cell, run, variant }) {
  const expressive = variant === 'expressive'
  return (
    <h2 className="hl-kin" key={run ? `${cell.id}-run` : `${cell.id}-idle`}>
      {cell.kin.map((w, i) => (
        <span
          key={i}
          className={`hl-w${w.accent ? ' accent' : ''}${expressive && w.fx ? ` fx-${w.fx}` : ''}`}
          style={{ '--i': i }}
        >
          {w.t}
        </span>
      ))}
    </h2>
  )
}

/* ---- message-visual dispatch ------------------------------------------ */

function MessageAnimation({ cell, style, running }) {
  if (style === 'grammar' || style === 'grammardive') {
    if (cell.grammar === 'tense') return <ReadSpec run={running} />
    if (cell.grammar === 'sentence') return <SentenceSpec run={running} />
    if (cell.grammar === 'drills') return <DrillsAnim run={running} />
    if (cell.grammar === 'quiz') return <QuizSpec run={running} />
    return <VocabSpec run={running} />
  }
  if (cell.anim === 'sentence') return <SentenceAnim run={running} />
  if (cell.anim === 'drills') return <DrillsAnim run={running} />
  return <RevealAnim run={running} />
}

export function MessageInner({ cell, style, running }) {
  if (style === 'kinetic' || style === 'dive') {
    return (
      <>
        <span className="hl-eyebrow">{cell.eyebrow}</span>
        <KineticHeadline cell={cell} run={running} variant={style === 'dive' ? 'calm' : 'expressive'} />
      </>
    )
  }
  if (style === 'appfirst') {
    return (
      <div className="hl-overlay-card">
        <span className="hl-eyebrow">{cell.eyebrow}</span>
        <h2 className="hl-overlay-head">{cell.headline}</h2>
      </div>
    )
  }
  // A cell can opt out of the recreated mini-animation (messageTextOnly): the message
  // is then just eyebrow + headline, and the REAL-app preview carries the illustration.
  return (
    <>
      <span className="hl-eyebrow">{cell.eyebrow}</span>
      {!cell.messageTextOnly && <MessageAnimation key={running ? 'run' : 'idle'} cell={cell} style={style} running={running} />}
      <h2 className="hl-cell-msg-head">{cell.headline}</h2>
    </>
  )
}

/* ---- the reusable story cell: message → (per-style handoff) → preview -- */

export function StoryCell({ cell, style, active, reduceMotion, portrait }) {
  const cycle = `${cell.id}:${style}:${active}:${reduceMotion}:${portrait}`
  const [beat, setBeat] = useState(() => ({ cycle, phase: 'message' }))
  // A new cell or playback mode starts at its message before the DOM commits.
  if (beat.cycle !== cycle) setBeat({ cycle, phase: 'message' })
  const phase = beat.cycle === cycle ? beat.phase : 'message'
  const messageMs = messageMsFor(cell, portrait)
  const videoRef = useRef(null)
  const appFirst = style === 'appfirst'

  // beat machine: message -> preview after MESSAGE_MS (held on message when reduced).
  useEffect(() => {
    if (!active || reduceMotion) return
    const t = setTimeout(() => setBeat({ cycle, phase: 'preview' }), messageMs)
    return () => clearTimeout(t)
  }, [active, reduceMotion, cycle, messageMs])

  // app-first plays the clip the whole time; others only once handed off.
  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    if (active && !reduceMotion && (appFirst || phase === 'preview')) {
      if (phase === 'preview' && !appFirst) { try { v.currentTime = 0 } catch { /* noop */ } }
      v.playbackRate = cell.rate ?? PREVIEW_RATE   // half speed by default; per-cell `rate` override (owner-tuned via /scrub)
      v.play().catch(() => {})
    } else {
      v.pause()
    }
  }, [phase, active, reduceMotion, appFirst, cell.rate, portrait])

  const running = active && !reduceMotion && (appFirst ? true : phase === 'message')
  const file = portrait && cell.fileMobile ? cell.fileMobile : cell.file
  // per-feature dive (owner-tuned via /scrub): each cell can set its own dive duration,
  // separately for desktop/phone; drives the CSS transition via --hl-dive (preview zoom)
  // and --hl-dive-msg (the message scale-out, a touch quicker). Defaults preserve the
  // general desktop value + the calmer phone value.
  const diveMs = portrait ? (cell.diveMobile ?? 1800) : (cell.diveDesktop ?? 1300)
  const diveVars = { '--hl-dive': `${diveMs}ms`, '--hl-dive-msg': `${Math.round(diveMs * 0.78)}ms` }

  return (
    <div className={`hl-stage${portrait ? ' is-portrait' : ''}`}>
      <span className="hl-stage-stripe" aria-hidden="true" />
      <div className={`hl-cell hl-cx-${style}${phase === 'preview' ? ' is-preview' : ''}${appFirst ? ' is-appfirst' : ''}`} style={diveVars}>
        <div className={`hl-cell-layer hl-cell-message${cell.messageTextOnly ? ' is-textonly' : ''}`}>
          <MessageInner cell={cell} style={style} running={running} />
        </div>
        <div className="hl-cell-layer hl-cell-preview">
          {/* key by file so the <video> reloads when the desktop/mobile src swaps */}
          <video
            key={file}
            ref={videoRef}
            className="hl-video"
            muted loop playsInline preload="none"
            poster={`${BASE}${file}-poster.jpg`}
            aria-hidden={!appFirst && phase !== 'preview'}
          >
            <source src={`${BASE}${file}.mp4`} type="video/mp4" />
          </video>
        </div>
      </div>
    </div>
  )
}
