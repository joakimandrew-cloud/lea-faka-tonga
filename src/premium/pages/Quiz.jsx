import EntryMotif from '../components/EntryMotif.jsx'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTitle } from '../lib/title.js'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion as Motion, useReducedMotion } from 'motion/react'
import quizzes from '@app/data/quizzes.json'
import chapters from '@app/data/chapters.json'
import { Md } from '../components/lesson/Blocks.jsx'
import { saveQuizScore, useProgress } from '../lib/progress.js'
import { QuizChoices, QuizExplanation } from '../components/practice/QuizParts.jsx'
import { practiceQuestions, resultAction } from '../lib/quiz-practice.js'
import '../styles/quiz.css'

function Ring({ right, total }) {
  const r = 70, c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 180 180" className="ring" aria-hidden="true">
      <circle cx="90" cy="90" r={r} className="ring-bg" />
      <Motion.circle
        cx="90" cy="90" r={r} className="ring-fg"
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        animate={{ strokeDashoffset: c * (1 - right / total) }}
        transition={{ duration: 1.6, delay: .3, ease: [.16, 1, .3, 1] }}
      />
    </svg>
  )
}

function Results({ quiz, n, answers, onRetry, onPractice }) {
  const total = quiz.questions.length
  const right = answers.filter((a, i) => quiz.questions[i].options[a]?.correct).length
  const { quiz: best } = useProgress()
  const nextQuiz = quizzes[String(n + 1)] ? n + 1 : null
  const action = resultAction(right, total)
  const line = action === 'next' ? 'Every one right.'
    : action === 'study' ? 'Worth another read of the lesson.'
    : total - right === 1 ? 'One to revisit.' : (total - right) + ' to revisit.'
  const missed = quiz.questions.map((q, i) => ({ q, i, a: answers[i] })).filter(x => !x.q.options[x.a]?.correct)

  return (
    <Motion.div className="qz-results" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .7, ease: [.16, 1, .3, 1] }}>
      <div className="qz-score">
        <Ring right={right} total={total} />
        <div className="qz-score-n">
          <Motion.span className="display" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .5 }}>{right}</Motion.span>
          <span>of {total}</span>
        </div>
      </div>
      <p className="qz-k">Lesson {n} quiz complete</p>
      <h1 className="qz-res-h display">{line}</h1>
      {best[n] && best[n].right > right && <p className="qz-best">Your best so far: {best[n].right} of {best[n].total}.</p>}

      {missed.length > 0 && <p className="qz-best">Practice keeps your quiz score at {right} of {total}.</p>}
      <div className="qz-res-actions">
        {action === 'next' && (
          nextQuiz
            ? <Link to={`/lessons/${nextQuiz}`} className="btn btn-primary">Next lesson · {nextQuiz} <EntryMotif size={20} index={nextQuiz - 1} /></Link>
            : <Link to="/lessons" className="btn btn-primary">Review all 52 lessons <EntryMotif size={20} index={n - 1} /></Link>
        )}
        {action === 'study' && <Link to={`/lessons/${n}`} className="btn btn-primary">Study this lesson <EntryMotif size={20} index={n - 1} /></Link>}
        {missed.length > 0 && (
          <button className={action === 'practice' ? 'btn btn-primary' : 'btn btn-ghost'} onClick={onPractice}>
            Retry missed {missed.length === 1 ? 'question' : 'questions'}
          </button>
        )}
        {action !== 'study' && <Link to={`/lessons/${n}`} className="btn btn-ghost">Study Lesson {n}</Link>}
        <button className="btn btn-ghost" onClick={onRetry}>Retake full quiz</button>
        {nextQuiz && <Link to={`/quizzes/${nextQuiz}`} className="btn btn-ghost">Lesson {nextQuiz} quiz</Link>}
      </div>

      {missed.length > 0 && (
        <div className="qz-review">
          <h2 className="qz-review-h">To revisit</h2>
          {missed.map(({ q, i, a }) => {
            const correct = q.options.find(o => o.correct)
            return (
              <div className="qz-rv" key={q.id}>
                <span className="qz-rv-n">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <p className="qz-rv-q"><Md text={q.prompt} /></p>
                  <p className="qz-rv-a no">You chose: <Md text={q.options[a].text} /></p>
                  <p className="qz-rv-a ok">Answer: <Md text={correct.text} /></p>
                  <p className="qz-rv-why"><Md text={correct.explanation} /></p>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </Motion.div>
  )
}

function PracticeResults({ right, total, practice, onBack, onPractice, onRetry }) {
  return (
    <div className="qz-results" role="status">
      <p className="qz-k">Practice complete</p>
      <h1 className="qz-res-h display">{right} of {total} right</h1>
      <p className="qz-best">Your full quiz score is still {practice.score}.</p>
      <div className="qz-res-actions">
        <button className="btn btn-primary" onClick={onBack}>Back to quiz result</button>
        <button className="btn btn-ghost" onClick={onPractice}>Practise again</button>
        <button className="btn btn-ghost" onClick={onRetry}>Retake full quiz</button>
      </div>
    </div>
  )
}

export default function Quiz() {
  const { num } = useParams()
  const n = Number(num)
  const fullQuiz = quizzes[String(n)]
  const [practice, setPractice] = useState(null)
  const quiz = practice ?? fullQuiz
  const lesson = chapters.find(c => c.chapter === n)
  useTitle(`Lesson ${n} quiz`)
  const [idx, setIdx] = useState(0)
  const [answers, setAnswers] = useState([])
  const [finished, setFinished] = useState(false)
  const footRef = useRef(null)
  const reduceMotion = useReducedMotion()

  const q = quiz?.questions[idx]
  const picked = answers[idx]
  const answered = picked !== undefined
  const total = quiz?.questions.length || 0
  const right = answers.filter((a, i) => quiz?.questions[i].options[a]?.correct).length

  const choose = useCallback((i) => {
    if (answered || !q) return
    setAnswers(a => { const next = [...a]; next[idx] = i; return next })
    // Bring the explanation and the Next button into view once they open.
    setTimeout(() => footRef.current?.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' }), reduceMotion ? 0 : 480)
  }, [answered, q, idx, reduceMotion])

  const next = useCallback(() => {
    if (!answered) return
    if (idx + 1 >= total) {
      setFinished(true)
      if (!practice) saveQuizScore(n, right, total)
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
    } else setIdx(idx + 1)
  }, [answered, idx, total, n, right, practice, reduceMotion])

  useEffect(() => {
    const onKey = (e) => {
      if (finished || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.target instanceof Element && e.target.closest('a, button, input, select, textarea, summary, [role="button"]')) return
      const k = e.key.toLowerCase()
      const map = { a: 0, b: 1, c: 2, d: 3, 1: 0, 2: 1, 3: 2, 4: 3 }
      if (k in map && q && map[k] < q.options.length) { e.preventDefault(); choose(map[k]) }
      if (k === 'enter' && answered) { e.preventDefault(); next() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [choose, next, answered, q, finished])

  if (!quiz) {
    return (
      <div className="qz wrap" style={{ padding: '140px var(--gutter)' }}>
        <h1 className="display" style={{ fontSize: 64 }}>No quiz for Lesson {num}</h1>
        <Link to="/quizzes/2" className="link">Try the Lesson 2 quiz</Link>
      </div>
    )
  }

  // The original answers stay in source order. A retry only replaces the
  // temporary round, so neither a full result nor a saved best can change.
  const startRound = nextPractice => {
    setPractice(nextPractice)
    setAnswers([])
    setIdx(0)
    setFinished(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  const retry = () => startRound(null)
  const practise = () => {
    const original = practice?.original ?? answers
    const questions = practiceQuestions(fullQuiz.questions, original)
    startRound({
      original,
      questions,
      score: (original.length - questions.length) + ' of ' + original.length,
    })
  }
  const backToResult = () => {
    setAnswers(practice.original)
    setIdx(practice.original.length - 1)
    setFinished(true)
    setPractice(null)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  const chosen = answered ? q.options[picked] : null

  return (
    <div className="qz">
      <div className="qz-top">
        <div className="qz-top-in">
          {practice
            ? <button className="qz-close" onClick={backToResult} aria-label="Leave practice, back to quiz result">×</button>
            : <Link to={`/lessons/${n}`} className="qz-close" aria-label={`Leave quiz, back to Lesson ${n}`}>×</Link>}
          <div className="qz-title">
            <span className="qz-k">Lesson {n} {practice ? 'practice' : 'quiz'}</span>
            <span className="qz-t">{practice ? 'Full quiz · ' + practice.score : lesson?.title}</span>
          </div>
          <div className="qz-segs" aria-label={`Question ${Math.min(idx + 1, total)} of ${total}`}>
            {quiz.questions.map((qq, i) => {
              const a = answers[i]
              const cls = a === undefined ? (i === idx && !finished ? 'cur' : '') : qq.options[a].correct ? 'ok' : 'no'
              return <i key={qq.id} className={cls} />
            })}
          </div>
          <span className="qz-tally" aria-live="polite">{right} right</span>
        </div>
      </div>

      <div className="qz-stage">
        <AnimatePresence mode="wait">
          {finished ? (
            practice
              ? <PracticeResults key="practice-result" right={right} total={total} practice={practice}
                  onBack={backToResult} onPractice={practise} onRetry={retry} />
              : <Results key="res" quiz={quiz} n={n} answers={answers} onRetry={retry} onPractice={practise} />
          ) : (
            <Motion.div
              key={q.id}
              className="qz-card"
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: .45, ease: [.16, 1, .3, 1] }}
            >
              <p className="qz-count"><span className="display">{String(idx + 1).padStart(2, '0')}</span> / {total}</p>
              <h1 className="qz-q"><Md text={q.prompt} /></h1>
              <QuizChoices q={q} picked={picked} answered={answered} choose={choose} />
              <AnimatePresence>
                {chosen && <QuizExplanation q={q} chosen={chosen} />}
              </AnimatePresence>
              <div className="qz-foot" ref={footRef}>
                <span className="qz-hint kbd-only">{answered ? <>Press <kbd>Enter</kbd> to continue</> : <>Press <kbd>A</kbd>–<kbd>D</kbd> to answer</>}</span>
                <button className="btn btn-primary" onClick={next} disabled={!answered}>
                  {idx + 1 < total ? 'Next question' : practice ? 'See practice result' : 'See your score'} <span className="arr">→</span>
                </button>
              </div>
            </Motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
