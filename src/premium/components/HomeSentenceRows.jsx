import DATA from '@app/data/sentence-frame-data.js'
import { SLIDES } from '../lib/home-sentences.js'
import { SlideSentence } from './HomeSlides.jsx'

// The slides' four sentences standing still, one to a row (2026-12-04). Every Tongan word, its part name and its English come
// from src/data/sentence-frame-data.js through home-sentences.js; nothing Tongan is typed here.
export default function HomeSentenceRows() {
  return (
    <ol className="home-rows">
      {SLIDES.map(slide => (
        <li key={slide.lesson} className="home-rows__row">
          <div>
            <p className="home-slides__lesson">Lesson {slide.lesson} · {DATA.titles[slide.lesson]}</p>
            <h3>{slide.title}</h3>
          </div>
          <div>
            <SlideSentence slide={slide} />
            <p className="home-slides__english">{slide.row.english}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}
