// One rule for where a learner goes next (ruled 2026-12-12): the homepage, the header and the phone menu read it, so their
// buttons name the same lesson and open the same place.
//
// A learner is "returning" once a lesson is finished, or Lesson 1 is under way past its first section. Anyone else keeps the
// first-visit opening. Opening a lesson from the dictionary or a search result is a detour: it does not take over the main
// button, and is offered as a small second link instead. A returning learner who reads past that lesson's first section has
// it under way: the main button then continues it, and the second link keeps the next lesson in order. Reading on from one
// lesson to the next counts as moving forward whether or not Finish was pressed.
import { useEffect, useMemo, useState } from 'react'
import { LESSON_PATH_EVENT, LESSON_PATH_KEY, readPath } from './lesson-path-store.js'
import { PREMIUM_PROGRESS_KEY } from './progress-migration.js'
import { useProgress } from './progress.js'

export const LESSON_COUNT = 52

const underWay = path => Number.isInteger(path?.read) && path.read >= 1

// The first unfinished lesson after n, going round to the start once Lesson 52 is passed.
function nextUnfinished(done, n) {
  for (let step = 1; step <= LESSON_COUNT; step++) {
    const lesson = (n + step - 1) % LESSON_COUNT + 1
    if (!done.has(lesson)) return lesson
  }
  return null
}

// A lesson past its first section reopens at the section last read.
export function lessonAddress(n, path) {
  return underWay(path) && path.at ? `/lessons/${n}#${encodeURIComponent(path.at)}` : `/lessons/${n}`
}

// The app leaves the scroll alone when an address names a section, so that it can go to it. Going to the top first means a saved
// section the lesson no longer has opens the lesson at its top, not part-way down.
export function leaveFromTop(event) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  if (event.currentTarget.hash) window.scrollTo({ top: 0, behavior: 'instant' })
}

/**
 * @param done  Set of finished lessons, in the order they were finished
 * @param last  the lesson opened last, or null
 * @param path  n => that lesson's saved path (lesson-path-store.js)
 * kind: 'start' (first visit), 'next' (unopened lesson), 'continue' (opened lesson) or 'complete' (all 52 finished)
 */
export function resumePoint({ done, last, path }) {
  if (done.size >= LESSON_COUNT) return { kind: 'complete', returning: true, lesson: null, to: '/lessons', label: 'Review lessons', other: null }

  const reading = n => underWay(path(n))
  const link = n => {
    const label = n === last || reading(n) ? `Continue Lesson ${n}` : `Start Lesson ${n}`
    return { lesson: n, to: lessonAddress(n, path(n)), label }
  }
  const returning = done.size > 0 || reading(1)
  const open = last && !done.has(last) ? last : null
  if (!returning) return { kind: 'start', returning, lesson: 1, to: '/lessons/1', label: 'Start Lesson 1', other: open && open !== 1 ? link(open) : null }

  let frontier = done.size ? nextUnfinished(done, [...done].at(-1)) : 1
  while (frontier < LESSON_COUNT && reading(frontier) && reading(frontier + 1) && !done.has(frontier + 1)) frontier++
  const inOrder = open && (done.has(open - 1) || reading(open - 1))
  const lesson = open && (inOrder || reading(open)) ? open : frontier
  const other = open && open !== lesson ? open : lesson !== frontier && !inOrder ? frontier : null
  return { kind: lesson === open || reading(lesson) ? 'continue' : 'next', returning, ...link(lesson), other: other && link(other) }
}

export function useResume() {
  const { done, last } = useProgress()
  const [saves, setSaves] = useState(0)
  useEffect(() => {
    const on = () => setSaves(count => count + 1)
    window.addEventListener(LESSON_PATH_EVENT, on)
    window.addEventListener('storage', on)
    return () => { window.removeEventListener(LESSON_PATH_EVENT, on); window.removeEventListener('storage', on) }
  }, [])
  const finished = [...done].join()
  const point = useMemo(
    () => resumePoint({ done: new Set(finished ? finished.split(',').map(Number) : []), last, path: readPath }),
    [finished, last, saves], // eslint-disable-line react-hooks/exhaustive-deps -- saves: the path store changed
  )
  return { ...point, finished: done.size }
}

// The homepage's first paint is the prerendered first visit, which says "Start Lesson 1". This runs in the page's head, before
// that paint, and holds it back for a returning learner until the app draws their opening; src/premium/styles/base.css does the hiding. If the
// app has not arrived after four seconds, the prerendered page shows after all. scripts/prerender.mjs writes it into "/" only.
export const RETURNING_FIRST_PAINT = `(function(){try{var r=function(k){return JSON.parse(localStorage.getItem(k)||'null')||{}};var d=r('${PREMIUM_PROGRESS_KEY}').done;var p=r('${LESSON_PATH_KEY}');var one=p.version===1&&p.lessons&&p.lessons['1']||{};if((Array.isArray(d)&&d.some(function(n){return n>=1&&n<=52}))||one.read>=1){var e=document.documentElement;e.setAttribute('data-returning','');setTimeout(function(){e.removeAttribute('data-returning')},4000)}}catch(e){}})()`
