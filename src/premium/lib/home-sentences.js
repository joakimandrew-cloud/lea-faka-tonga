import DATA from '@app/data/sentence-frame-data.js'

// The homepage's four sentences: which lesson's row of the film data each one is, its title, and which of its parts to mark.
export const HEADING = Object.fromEntries(DATA.frame.columns.map(column => [column.key, column.heading]))
const row = lesson => DATA.frame.rows.find(item => item.lesson === lesson)
const BASE = new Set(['tense', 'pron', 'verb'])

export const SLIDES = [
  { lesson: 1, title: 'One sentence, three parts.', marked: () => true },
  { lesson: 2, title: 'Change one part.', marked: part => part.shaded },
  { lesson: 4, title: 'Add detail.', marked: part => !BASE.has(part.col) },
  { lesson: 9, title: 'Say what did not happen.', marked: part => part.shaded },
].map(slide => ({ ...slide, row: row(slide.lesson) }))
