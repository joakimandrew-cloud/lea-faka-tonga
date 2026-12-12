// Fixed event names only. Count the activation, not a completed file transfer.
// Repeated taps are distinct. No learner, lesson, search or URL is interpolated.
const EVENTS = {
  pdf: { path: 'book-download-pdf', title: 'Book download (PDF)' },
  epub: { path: 'book-download-epub', title: 'Book download (EPUB)' },
  start: { path: 'lesson-start', title: 'Start lesson' },
}

export function countCourseEvent(kind, win = globalThis.window) {
  if (!Object.hasOwn(EVENTS, kind) || !win) return false
  try {
    const counter = win.goatcounter
    if (!counter || typeof counter.count !== 'function') return false
    if (win.location?.search || win.localStorage?.getItem('skipgc') === 't') return false
    if (typeof counter.filter === 'function' && counter.filter()) return false
    counter.count({ ...EVENTS[kind], event: true, referrer: '' })
    return true
  } catch {
    // A storage restriction or blocked analytics must never interrupt the link.
    return false
  }
}

export const countPdfTap = () => countCourseEvent('pdf')
export const countEpubTap = () => countCourseEvent('epub')
export const countStartTap = () => countCourseEvent('start')
