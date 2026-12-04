import { Link } from 'react-router-dom'

// Three still links in place of the moving practice preview (2026-11-17). Since 2026-12-04 each line says where its link goes, and the quiz is Lesson 1's.
const SURFACES = [
  { id: 'drills', name: 'Drills', description: 'Change the tense of a Lesson 2 sentence.', to: '/drill/tense-swap', action: 'Try a drill' },
  { id: 'quizzes', name: 'Quizzes', description: 'Answer 10 questions on Lesson 1.', to: '/quizzes/1', action: 'Try the Lesson 1 quiz' },
  { id: 'cards', name: 'Flip cards', description: 'Turn over the words from Lesson 1.', to: '/cards?lesson=1', action: 'Try the flip cards' },
]

export default function HomePracticeCards() {
  return (
    <ul className="home-practice">
      {SURFACES.map(surface => (
        <li key={surface.id}>
          <Link className="home-practice__card" to={surface.to}>
            <h3>{surface.name}</h3>
            <p>{surface.description}</p>
            <span className="wr-home__more">{surface.action} <span aria-hidden="true">›</span></span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
