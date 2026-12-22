import { COURSE_CLOSING } from '@app/seo/learning-paths.js'
import '../styles/learning-paths.css'

// The page's last section: one heading and the main button. Its three columns of links came off on 2026-12-22, because the footer
// directly below lists the same pages.
export default function LearningPaths({ children }) {
  return (
    <section className="learning-paths" aria-labelledby="learning-paths-heading">
      <div className="wr-home__col learning-paths__inner">
        <h2 id="learning-paths-heading">{COURSE_CLOSING.heading}</h2>
        {children}
      </div>
    </section>
  )
}
