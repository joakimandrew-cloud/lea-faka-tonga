import { Link } from 'react-router-dom'
import DATA from '@app/data/sentence-frame-data.js'
import { HOME_STAGES } from '../lib/home-stages.js'

// The six stages of the course (2026-11-17). Since 2026-12-12 each one opens to its lessons, so all 52 can be reached from here;
// every stage starts closed. The lesson titles are the course's own, from the film data the homepage already loads.
export default function HomeStages() {
  return (
    <div className="home-stages">
      <ol className="home-stages__list">
        {HOME_STAGES.map((stage, index) => (
          <li key={stage.name}>
            <details className="home-stages__stage">
              <summary className="home-stages__row">
                <span className="home-stages__number" aria-hidden="true">{index + 1}</span>
                <span className="home-stages__name">{stage.name}</span>
                <span className="home-stages__range">Lessons {stage.first} to {stage.last}</span>
                <span className="home-stages__mark" aria-hidden="true" />
              </summary>
              <ol className="home-stages__lessons" start={stage.first}>
                {Array.from({ length: stage.last - stage.first + 1 }, (_, at) => stage.first + at).map(lesson => (
                  <li key={lesson}>
                    <Link to={`/lessons/${lesson}`}><span className="home-stages__lesson">{lesson}</span> {DATA.titles[lesson]}</Link>
                  </li>
                ))}
              </ol>
            </details>
          </li>
        ))}
      </ol>
      <Link className="wr-home__more" to="/lessons">Browse all 52 lessons <span aria-hidden="true">›</span></Link>
    </div>
  )
}
