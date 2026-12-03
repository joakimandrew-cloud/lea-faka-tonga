// The figure clock. A figure holds only (scene, t); every pixel comes from a pure
// frame function of those two. This module decides when t moves:
//   - auto-play in a loop while at least half the figure is in view, or, where the
//     figure is taller than that allows, while it covers half the screen: one example
//     plays, its finished frame holds long enough to read, then the next example
//     (or, with one example, the same again) starts from the top;
//   - one moving thing per screen, a page-wide queue: two figures both half in view
//     take one example each in turn, the one most in view first, and a figure that has
//     slipped under half gives way to one that has come in;
//   - scrolled away mid-example, a figure rests on that example's finished frame
//     and picks up with the next example when it comes back;
//   - a tap, a click or a key press in the figure hands it to the student. Ten seconds
//     after their last one it goes on by itself, from the frame they left. A swipe that
//     only scrolls the page is not a tap (DECISIONS 2026-12-03: the lesson animations
//     run by themselves and do not depend on the reader);
//   - with reduced motion the figure opens on its rest state and steps jump.
// It also hangs a seek handle on the element so the /scrub hub and the capture
// tools can render an exact frame.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

/** How long a finished example stays before the next one starts. */
export const LOOP_HOLD_MS = 3200
/** The next example's first frame shows this long before it moves, so the cut reads as a new start. */
export const LOOP_LEAD_MS = 600
/** A Lesson 1 figure's first change comes this soon after it is scrolled to, so it never reads as a still (roundTurn). */
export const LOOP_FIRST_MS = 1000
/** A figure the student has used goes on by itself this long after their last tap, or after the move it started ends. */
export const LOOP_BACK_MS = 10000

const entries = new Map()
let runner = null

// Who is next: the figure that has waited longest, and of two that have not run yet the one most in view. Until
// 2026-12-03 the one most in view was always next, so a second figure three quarters in view never moved at all.
function nextInLine() {
  let best = null
  for (const entry of entries.values()) {
    if (entry === runner || entry.stopped || !entry.inView()) continue
    if (!best || entry.lastRun < best.lastRun || (entry.lastRun === best.lastRun && entry.ratio > best.ratio)) best = entry
  }
  return best
}

function pump() {
  // The one moving keeps its turn while it is in view. Once it is not, it rests as soon as another has come in.
  if (runner?.inView()) return
  const next = nextInLine()
  if (!next) return
  runner?.rest()
  runner = next
  next.start()
}

function release(entry) {
  if (runner === entry) {
    runner = null
    pump()
  }
}

export function reducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

/** ?still=1 keeps every figure from auto-playing, for the capture tools only: a production build
 *  folds __TEST_BUILD__ to false, so the flag does nothing there. */
export function stillPage() {
  return __TEST_BUILD__ && typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('still')
}

/**
 * One figure's place in the page-wide queue of moving figures, with no React in it (figure-loops.test.js
 * drives it). The figure is offered a turn whenever enough of `node` is in view and no other figure is moving.
 * `handlers.current` holds its moves:
 *   play(turn)    runs one pass and calls `turn.done()` when it is over; `turn.later(fn, ms)` is a timer the queue
 *                 cancels if the turn is cut short, and `turn.first` says this is the first turn since the figure
 *                 came into view, or since the student let it be;
 *   away()        the figure was scrolled off mid-turn, or gave way to another;
 *   interrupt()   a tap stopped it mid-turn;
 *   busy()        true while the student is still at work in it, so the loop keeps waiting;
 *   back()        the loop has the figure again.
 * Returns `stop`, the student's tap, and `leave`. `stop(true)` is the capture tools' seek: it holds for good.
 */
export function takePlace({ id, node, handlers }) {
  const timers = new Set()
  const clear = () => {
    timers.forEach(clearTimeout)
    timers.clear()
  }
  let quiet = 0
  let held = false
  const entry = { ratio: 0, covers: false, first: true, lastRun: 0, stopped: false }
  // Half of it shows, or, where it is taller than that allows, it covers half the screen.
  entry.inView = () => entry.ratio >= 0.5 || entry.covers
  const end = () => {
    clear()
    delete node.dataset.running
    release(entry)
  }
  // Cut short, it rests on a finished frame, so it reads as a still, and starts afresh when it comes back.
  entry.rest = () => {
    clear()
    handlers.current.away?.()
    entry.first = true
    delete node.dataset.running
    runner = null
  }
  entry.start = () => {
    entry.lastRun = performance.now()
    node.dataset.running = 'true'
    const { first } = entry
    entry.first = false
    handlers.current.play({
      first,
      later: (fn, ms) => {
        const timer = setTimeout(() => {
          timers.delete(timer)
          if (runner === entry) fn()
        }, ms)
        timers.add(timer)
      },
      done: () => {
        if (runner === entry) end()
      },
    })
  }
  entries.set(id, entry)
  const io = new IntersectionObserver(seen => {
    // Several crossings can arrive at once when the page is busy; the last one is where the figure is now.
    const e = seen.at(-1)
    entry.ratio = e.isIntersecting ? e.intersectionRatio : 0
    entry.covers = e.isIntersecting && Boolean(e.rootBounds) && e.intersectionRect.height >= e.rootBounds.height / 2
    if (entry.ratio < 0.1) entry.first = true
    if (runner === entry && entry.ratio < 0.1) entry.rest()
    pump()
  }, { threshold: [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1] })
  io.observe(node)

  // Is the keyboard on one of its buttons? Asked as the focus arrives: a button clicked with the mouse turns
  // :focus-visible later, at the first arrow key that only scrolls the page.
  let keyed = false
  const onFocus = e => { keyed = e.target.matches(':focus-visible') }
  node.addEventListener('focusin', onFocus)
  const keyboardHere = () => keyed && node.contains(node.ownerDocument.activeElement)

  const goOn = () => {
    // Not while they are still at work in it, or a keyboard reader is on one of its buttons.
    if (handlers.current.busy?.() || keyboardHere()) {
      quiet = setTimeout(goOn, LOOP_BACK_MS)
      return
    }
    entry.stopped = false
    entry.first = true
    handlers.current.back?.()
    pump()
  }
  const stop = forGood => {
    held ||= forGood === true
    clearTimeout(quiet)
    if (!held) quiet = setTimeout(goOn, LOOP_BACK_MS)
    if (entry.stopped) return
    entry.stopped = true
    if (runner === entry) {
      clear()
      handlers.current.interrupt?.()
      end()
    }
  }
  const leave = () => {
    clearTimeout(quiet)
    node.removeEventListener('focusin', onFocus)
    io.disconnect()
    if (entries.get(id) === entry) entries.delete(id)
    if (runner === entry) end()
    clear()
  }
  return { stop, leave }
}

/** A figure's place in the queue while `enabled` (takePlace above). Returns `stop`. */
export function useAutoTurn({ id, rootRef, enabled, play, away, interrupt, busy, back }) {
  // The latest handlers, so a turn always runs with this render's state.
  const handlers = useRef(null)
  useLayoutEffect(() => {
    handlers.current = { play, away, interrupt, busy, back }
  })
  const place = useRef(null)

  useEffect(() => {
    const node = rootRef.current
    if (!enabled || !node || typeof IntersectionObserver === 'undefined') return undefined
    const mine = takePlace({ id, node, handlers })
    place.current = mine
    return () => {
      place.current = null
      mine.leave()
    }
  }, [enabled, id, rootRef])

  return useCallback(forGood => place.current?.stop(forGood), [])
}

/** How long a change in a Lesson 1 figure takes to settle before the turn passes on, so two never move at once. */
export const SETTLE_MS = 600

/**
 * A turn of a figure that shows one of `count` states at a time (Figures 1.1 to 1.3): from the one showing (`at`) on to
 * the first again, or `steps` of them where the whole round is too long for one turn.
 */
export const roundTurn = (count, show, { at = 0, steps = count - at, dwell = LOOP_HOLD_MS } = {}) => turn => {
  const hold = turn.first ? LOOP_FIRST_MS : dwell
  for (let i = 1; i <= steps; i += 1) turn.later(() => show((at + i) % count), hold + dwell * (i - 1))
  turn.later(turn.done, hold + dwell * (steps - 1) + SETTLE_MS)
}

/** When Figure 1.4's count takes each of its three steps. */
export const COUNT_MS = [500, 1300, 2100]

/** A turn of Figure 1.4: the count goes on from `step`, and the finished one holds like any other example. */
export const countTurn = (step, show) => turn => {
  const since = step > 0 ? COUNT_MS[step - 1] : 0
  for (let i = step; i < COUNT_MS.length; i += 1) turn.later(() => show(i + 1), COUNT_MS[i] - since)
  turn.later(turn.done, COUNT_MS.at(-1) - since + LOOP_HOLD_MS)
}

/**
 * `onLoop` runs as each turn of the loop starts, so the figure can let go of what the student had picked in it.
 * It may return the moment the example should go on from, where that is not the frame the clock stands on
 * (Infinity: its end, so the next pass starts).
 */
export function useFigureClock({ id, rootRef, timelines, external = null, autoplay = true, scenes = 1, onFrame, onLoop }) {
  const reduced = useMemo(reducedMotion, [])
  const [scene, setScene] = useState(0)
  const [t, setT] = useState(() => (reduced ? timelines[0].duration : 0))
  const [running, setRunning] = useState(false)
  // How many times the loop has started a new example: a one-scene Grid fills a different cell each time.
  const [pass, setPass] = useState(0)
  // The student has played the figure themselves, so its end offers Play again, until the loop has it back.
  const [driven, setDriven] = useState(false)
  const raf = useRef(0)
  const clock = useRef({ t: reduced ? timelines[0].duration : 0, scene: 0 })

  const timeline = timelines[scene]
  const duration = timeline.duration

  const cancel = useCallback(() => {
    cancelAnimationFrame(raf.current)
    raf.current = 0
  }, [])

  const write = useCallback(value => {
    clock.current.t = value
    setT(value)
  }, [])

  const playTo = useCallback((target, done) => {
    cancel()
    const from = clock.current.t
    if (reduced) {
      write(target)
      setRunning(false)
      done?.()
      return
    }
    if (Math.abs(target - from) < 1) {
      write(target)
      done?.()
      return
    }
    setRunning(true)
    let last = performance.now()
    const dir = target > from ? 1 : -1
    const step = now => {
      const dt = Math.min(64, now - last)
      last = now
      const next = clock.current.t + dt * dir
      if ((dir > 0 && next >= target) || (dir < 0 && next <= target)) {
        write(target)
        raf.current = 0
        setRunning(false)
        done?.()
        return
      }
      write(next)
      raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
  }, [cancel, reduced, write])

  const goToScene = useCallback(index => {
    if (index === clock.current.scene) return
    clock.current.scene = index
    setScene(index)
  }, [])

  // The loop: one example per turn in the page-wide queue.
  const stopTurn = useAutoTurn({
    id,
    rootRef,
    enabled: external === null && autoplay && !reduced && !stillPage(),
    // A move the student started is still running.
    busy: () => raf.current !== 0,
    play: turn => {
      setDriven(false)
      const from = onLoop?.()
      if (from != null) write(Math.min(from, timelines[clock.current.scene].duration))
      const begin = () => playTo(timelines[clock.current.scene].duration, () => turn.later(turn.done, LOOP_HOLD_MS))
      if (clock.current.t < timelines[clock.current.scene].duration - 1) {
        begin()
        return
      }
      // The last example's finished frame is showing: the next example, from its first frame.
      goToScene((clock.current.scene + 1) % scenes)
      setPass(n => n + 1)
      write(0)
      turn.later(begin, LOOP_LEAD_MS)
    },
    away: () => {
      cancel()
      setRunning(false)
      write(timelines[clock.current.scene].duration)
    },
    interrupt: () => {
      cancel()
      setRunning(false)
      const rest = timelines[clock.current.scene].rests.find(ms => ms > clock.current.t + 1)
      if (rest !== undefined) playTo(rest)
    },
  })

  // A held clock: Structure C drives t from the scroll position.
  useEffect(() => {
    if (external === null) return
    clock.current.t = external
  }, [external])

  /** A tap anywhere in the figure: the loop stops at the next resting frame, and goes on later (takePlace). */
  const stopAuto = stopTurn

  /** The student's own move: the quiet time before the loop goes on is counted from where it comes to rest. */
  const playFor = useCallback(target => playTo(target, stopTurn), [playTo, stopTurn])

  /** Next change: run to the next rest; at the end, back to the start. */
  const next = useCallback(() => {
    stopTurn()
    // An end the loop reached is stepped through from the top; one the student reached plays again whole.
    const again = driven || reduced
    setDriven(true)
    const tl = timelines[clock.current.scene]
    const now = clock.current.t
    if (now >= tl.duration - 1) {
      cancel()
      write(0)
      if (!reduced) playFor(again ? tl.duration : (tl.rests[0] ?? tl.duration))
      return
    }
    const rest = tl.rests.find(ms => ms > now + 1) ?? tl.duration
    playFor(rest)
  }, [cancel, driven, playFor, reduced, stopTurn, timelines, write])

  /** Another example: the next scene, played once as the answer to the tap. */
  const another = useCallback(() => {
    stopTurn()
    setDriven(true)
    cancel()
    const nextScene = (clock.current.scene + 1) % scenes
    goToScene(nextScene)
    const tl = timelines[nextScene]
    if (reduced) {
      write(tl.duration)
      return
    }
    write(0)
    playFor(tl.duration)
  }, [cancel, goToScene, playFor, reduced, scenes, stopTurn, timelines, write])

  /** Jump to a span of the timeline and play it: a lane tap in a Fork. */
  const playSpan = useCallback((from, to, sceneIndex) => {
    stopTurn()
    setDriven(true)
    cancel()
    if (Number.isInteger(sceneIndex)) goToScene(sceneIndex)
    if (reduced) {
      write(to)
      return
    }
    write(from)
    playFor(to)
  }, [cancel, goToScene, playFor, reduced, stopTurn, write])

  /** Exact frame, for /scrub and the capture tools: the figure then holds it for good. */
  const seek = useCallback((ms, sceneIndex) => {
    stopTurn(true)
    cancel()
    flushSync(() => {
      if (Number.isInteger(sceneIndex) && sceneIndex !== clock.current.scene) {
        clock.current.scene = sceneIndex
        setScene(sceneIndex)
      }
      setRunning(false)
      clock.current.t = ms
      setT(ms)
    })
    if (rootRef.current) delete rootRef.current.dataset.running
  }, [cancel, rootRef, stopTurn])

  const shown = external === null ? t : external

  useEffect(() => {
    onFrame?.(scene, shown, timeline)
  }, [onFrame, scene, shown, timeline])

  useEffect(() => {
    const node = rootRef.current
    if (!node) return undefined
    const api = {
      id,
      seek,
      get scene() { return clock.current.scene },
      get t() { return clock.current.t },
      scenes,
      duration: sceneIndex => timelines[sceneIndex ?? clock.current.scene].duration,
      beats: sceneIndex => timelines[sceneIndex ?? clock.current.scene].beats,
      rests: sceneIndex => timelines[sceneIndex ?? clock.current.scene].rests,
    }
    node.__figure = api
    window.__lessonFigures = window.__lessonFigures || {}
    window.__lessonFigures[id] = api
    return () => {
      if (window.__lessonFigures?.[id] === api) delete window.__lessonFigures[id]
    }
  }, [id, rootRef, scenes, seek, timelines])

  useEffect(() => () => cancel(), [cancel])

  const atRest = shown >= duration - 0.5
  // Play again only where the student brought the figure to its end, or reduced motion opened it there.
  const playAgain = atRest && (driven || reduced)
  return { scene, t: shown, running, atRest, playAgain, pass, duration, timeline, next, another, playSpan, stopAuto, seek, reduced }
}
