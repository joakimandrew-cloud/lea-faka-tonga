/**
 * QuestionAnswerMatchCore — Ch 11.
 *
 * In sentences with a pronoun, question words sit where the answer goes.
 * For example, mei fē? → mei Tonga, 'anefē? → 'aneafi,
 * he fihá? → he fitú, 'i fē? → 'i fale mohe, ki fē? → ki kolo. The drill is
 * a click-to-pair matcher: click a question card, then its answer partner.
 * Right pair → both lock green. Wrong pair → quick terracotta flash, both
 * deselect.
 *
 * Two questions ask for a clock time. The longer reply repeats the
 * subject of the matching question.
 *
 * All Tongan is verbatim from book/Chapter-11.md (Exercise 4 + chapter
 * examples). The ʻokina here is U+02BB to match the app's other drills.
 */

import { useState, useEffect } from 'react'
import DeckComplete from './DeckComplete'

const PAIRS = [
  { q: { id: 'kife',   tongan: 'Té ke ʻalu ki fē?' },
    a: { id: 'kikolo', tongan: 'Ki kolo.' },
    why: 'ki fē = "where to". The answer fills the same slot with ki + a place: ki kolo (to town).' },
  { q: { id: 'meife',  tongan: 'Naʻá ke haʻu mei fē?' },
    a: { id: 'meitonga', tongan: 'Naʻá ku haʻu mei Tonga.' },
    why: 'mei fē = "where from". The answer echoes mei + a place: mei Tonga (from Tonga).' },
  { q: { id: 'anefe_foki', tongan: 'Naʻá ke foki ʻanefē?' },
    a: { id: 'aneafi_foki', tongan: 'Naʻá ku foki ʻaneafi.' },
    why: 'ʻanefē = "when (past)". It sits after the verb, so a past time word fills the slot: ʻaneafi (yesterday). The verb foki marks this as the partner.' },
  { q: { id: 'fiha_kamata', tongan: 'Té ke kamata he fihá?' },
    a: { id: 'hefitu', tongan: 'He fitú.' },
    why: 'he fihá = "at what time". He fitú means “at seven”. A short time can answer either clock question. Here the other pair repeats tau kamata.' },
  { q: { id: 'ife_mohe', tongan: 'Naʻá ke mohe ʻi fē?' },
    a: { id: 'ifalemohe', tongan: 'ʻI fale mohe.' },
    why: 'ʻi fē = "where at". The answer fills the slot with ʻi + a place: ʻi fale mohe (in the dormitory).' },
  { q: { id: 'fiha_kamata_ako', tongan: 'Te tau kamata ako he fihá?' },
    a: { id: 'hevalu', tongan: 'Tau kamata he valú.' },
    why: 'He valú means “at eight”. The question and answer both use tau kamata.' },
]

function shuffle(arr) {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export default function QuestionAnswerMatchCore() {
  // Shuffle each column independently so the rows don't line up.
  const [qCards, setQCards] = useState(() => shuffle(PAIRS.map(p => p.q)))
  const [aCards, setACards] = useState(() => shuffle(PAIRS.map(p => p.a)))
  const [selectedQ, setSelectedQ] = useState(null)
  const [pairs, setPairs] = useState({})  // { qId: aId }
  const [wrongFlash, setWrongFlash] = useState(null) // {qId, aId} for terracotta
  const [score, setScore] = useState({ right: 0, total: 0 })
  const [streak, setStreak] = useState(0)

  const allPaired = Object.keys(pairs).length === PAIRS.length
  const correctMap = Object.fromEntries(PAIRS.map(p => [p.q.id, p.a.id]))

  useEffect(() => {
    if (!wrongFlash) return
    const t = setTimeout(() => setWrongFlash(null), 700)
    return () => clearTimeout(t)
  }, [wrongFlash])

  const handleQClick = (qId) => {
    if (pairs[qId]) return
    if (allPaired) return
    setSelectedQ(prev => prev === qId ? null : qId)
  }

  const handleAClick = (aId) => {
    if (Object.values(pairs).includes(aId)) return
    if (allPaired) return
    if (!selectedQ) return
    const isRight = correctMap[selectedQ] === aId
    setScore(s => ({ right: s.right + (isRight ? 1 : 0), total: s.total + 1 }))
    setStreak(s => isRight ? s + 1 : 0)
    if (isRight) {
      setPairs(prev => ({ ...prev, [selectedQ]: aId }))
      setSelectedQ(null)
    } else {
      setWrongFlash({ qId: selectedQ, aId })
      setSelectedQ(null)
    }
  }

  const handleReset = () => {
    setQCards(shuffle(PAIRS.map(p => p.q)))
    setACards(shuffle(PAIRS.map(p => p.a)))
    setSelectedQ(null)
    setPairs({})
    setWrongFlash(null)
  }

  const handleNewRound = () => {
    setQCards(shuffle(PAIRS.map(p => p.q)))
    setACards(shuffle(PAIRS.map(p => p.a)))
    setSelectedQ(null)
    setPairs({})
  }

  return (
    <section className="pcs-card">
      <div className="pcs-card-row">
        <div className="pcs-progress">{Object.keys(pairs).length} / {PAIRS.length} paired</div>
        <div className="pcs-stats">
          <span className="pcs-stat">
            <span className="pcs-stat-value">{score.right}</span>
            <span className="pcs-stat-label"> / {score.total} correct</span>
          </span>
          {streak > 1 && (
            <span className="pcs-stat pcs-streak">
              <span className="pcs-stat-value">{streak}</span>
              <span className="pcs-stat-label"> in a row</span>
            </span>
          )}
          <button onClick={handleReset} className="pcs-reset" aria-label="Reset">reset</button>
        </div>
      </div>

      <div className="pcs-noun-frame">
        <div className="pcs-question">Use each answer once. For the two clock questions, match the pair that repeats tau kamata first.</div>
      </div>

      <div className="pcs-pair-cols" style={{ display: 'flex', gap: '1.5rem', justifyContent: 'space-between' }}>
        <div style={{ flex: 1 }}>
          <div className="pcs-form-note" style={{ marginBottom: '0.5rem' }}>Question</div>
          {qCards.map(card => {
            const isPaired = !!pairs[card.id]
            const isSelected = selectedQ === card.id
            const isWrongFlash = wrongFlash?.qId === card.id
            const cls = [
              'pcs-btn',
              isPaired ? 'is-answer' : '',
              isWrongFlash ? 'is-chosen-wrong' : '',
            ].filter(Boolean).join(' ')
            const style = isSelected ? { outline: '2px solid var(--accent)', outlineOffset: '2px' } : {}
            return (
              <button
                key={card.id}
                onClick={() => handleQClick(card.id)}
                disabled={isPaired || allPaired}
                className={cls}
                style={{ ...style, width: '100%', marginBottom: '0.5rem' }}
              >
                <span className="pcs-btn-label">{card.tongan}</span>
              </button>
            )
          })}
        </div>

        <div style={{ flex: 1 }}>
          <div className="pcs-form-note" style={{ marginBottom: '0.5rem' }}>Answer</div>
          {aCards.map(card => {
            const isPaired = Object.values(pairs).includes(card.id)
            const isWrongFlash = wrongFlash?.aId === card.id
            const cls = [
              'pcs-btn',
              isPaired ? 'is-answer' : '',
              isWrongFlash ? 'is-chosen-wrong' : '',
            ].filter(Boolean).join(' ')
            return (
              <button
                key={card.id}
                onClick={() => handleAClick(card.id)}
                disabled={isPaired || allPaired}
                className={cls}
                style={{ width: '100%', marginBottom: '0.5rem' }}
              >
                <span className="pcs-btn-label">{card.tongan}</span>
              </button>
            )
          })}
        </div>
      </div>

      {allPaired && (
        <div className="pcs-reveal">
          <div className="pcs-verdict">
            <span className="pcs-right">All paired.</span> In sentences with a pronoun, the question word sits where the answer goes.
          </div>
          <div className="pcs-why">
            <div className="pcs-why-label">Why each pair fits</div>
            {PAIRS.map(p => (
              <div key={p.q.id} className="pcs-why-text" style={{ marginBottom: '0.4rem' }}>
                <strong>{p.q.tongan}</strong> → <strong>{p.a.tongan}</strong>: {p.why}
              </div>
            ))}
          </div>
          {/* UX-09 (2026-09-03): the matcher ends on the same card every other
              drill ends on, so a finished round says so and offers the way
              back to the lesson as well as another round. */}
          <DeckComplete
            right={score.right}
            total={score.total}
            onAgain={handleNewRound}
            againLabel="New round →"
            onFresh={handleReset}
            message="Every pair matched."
          />
        </div>
      )}
    </section>
  )
}
