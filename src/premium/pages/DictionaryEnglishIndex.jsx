import { Link } from 'react-router-dom'
import { DICTIONARY } from '../lib/dictionary-data.js'
import { ENGLISH_INDEX_HEADING, ENGLISH_INDEX_INTRO, englishIndexGroups } from '../lib/dictionary-pages.js'
import '../styles/catalog.css'
import '../styles/dictionary.css'

// /dictionary/english: every English page from A to Z (plan
// 2026-12-12-english-answer-pages, option A of the thin-pages recommendation,
// ruled 2026-12-12). Every English page stays eligible for Google; this list
// lets a reader, and a crawler, reach each one the way /dictionary reaches
// every Tongan word page. The title and description are static
// (STATIC_META in src/seo/meta.js).

const GROUPS = englishIndexGroups(DICTIONARY.english)

export default function DictionaryEnglishIndex() {
  return (
    <div className="catalog-page dictionary-catalog dictionary-english-index-page">
      <header className="catalog-hero band grain">
        <div className="wrap">
          <p className="eyebrow"><Link to="/dictionary">Dictionary</Link><span aria-hidden="true">·</span><span>English to Tongan</span></p>
          <h1 className="display">{ENGLISH_INDEX_HEADING}</h1>
          <p>{ENGLISH_INDEX_INTRO}</p>
        </div>
      </header>
      <div className="wrap catalog-body">
        <nav className="dictionary-english-letters" aria-label="Jump to a letter">
          {GROUPS.map(([letter]) => <a key={letter} href={`#letter-${letter.toLowerCase()}`}>{letter}</a>)}
        </nav>
        {GROUPS.map(([letter, pages]) => (
          <section key={letter} className="dictionary-group" aria-labelledby={`letter-${letter.toLowerCase()}`}>
            <h2 id={`letter-${letter.toLowerCase()}`} className="dictionary-group-title">{letter}</h2>
            <ul className="dictionary-english-index">
              {pages.map(page => <li key={page.slug}><Link to={page.path}>{page.headword}</Link></li>)}
            </ul>
          </section>
        ))}
        <p className="dictionary-note">Searching in Tongan or English instead? <Link to="/dictionary">Search the dictionary</Link>.</p>
      </div>
    </div>
  )
}
