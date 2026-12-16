import { Link, useParams } from 'react-router-dom'
import { dictionaryPageMeta, STATIC_META } from '@app/seo/meta.js'
import { DictionaryMissing, EntryRow, Neighbours, SiblingComparison } from '../components/DictionaryBits.jsx'
import { DICTIONARY } from '../lib/dictionary-data.js'
import { englishPageLead } from '../lib/dictionary-pages.js'
import { usePageMeta } from '../lib/title.js'
import '../styles/catalog.css'
import '../styles/dictionary.css'

// /dictionary/english/<slug>: "How to say <word> in Tongan" (plan 2026-11-18-
// dictionary-search-and-word-pages). The English words come from the meanings
// in the data (deriveEnglishHeadwords in ../lib/dictionary-pages.js) and from
// the English search words tied to rows (dictionary-english-keys.json,
// DECISIONS.md 2026-11-18); each page lists every Tongan word that has the
// sense or is tied to the word, with the meaning in full as the data has it.
// A searched phrase with an answer (dictionary-english-answers.json) shows the
// phrases the lessons print for it above that list.

// Text with its Tongan marked, as dictionary-answers.js splits it.
function Segments({ parts }) {
  return parts.map((part, index) => (part.tongan
    ? <span key={index} className="to" lang="to">{part.text}</span>
    : <span key={index}>{part.text}</span>))
}

// The answer block (plan 2026-12-12-english-answer-pages): the phrases a lesson
// prints for the searched English, then notes, then where to learn them.
function Answer({ answer, headword }) {
  return (
    <section className="dictionary-answer" aria-label={`Saying ${headword} in Tongan`}>
      <ul className="dictionary-answer-phrases">
        {answer.phrases.map(phrase => (
          <li key={phrase.tongan} className="dictionary-pair">
            <span className="dictionary-pair-to to" lang="to">{phrase.display}</span>
            <span className="dictionary-answer-english">{phrase.english}</span>
            {phrase.use && <span className="dictionary-pair-en">{phrase.use}</span>}
            {phrase.lesson && <Link className="dictionary-lesson" to={phrase.lesson.href}>{phrase.lesson.label}</Link>}
          </li>
        ))}
      </ul>
      {answer.reply && (
        <p className="dictionary-answer-note dictionary-answer-reply">
          <strong>The reply:</strong> <span className="to" lang="to">{answer.reply.display}</span> {answer.reply.english}
          {answer.reply.use && <> {answer.reply.use}</>}
        </p>
      )}
      {answer.notes.map((note, index) => <p key={index} className="dictionary-answer-note"><Segments parts={note} /></p>)}
      <nav className="dictionary-answer-links" aria-label="Learn it">
        {answer.links.map(item => <Link key={item.to} to={item.to}>{item.label}</Link>)}
      </nav>
    </section>
  )
}

const MISSING_META = { title: 'Not in the dictionary | Tongan Dictionary', description: STATIC_META['/dictionary'].description }

export default function DictionaryEnglish() {
  const { slug } = useParams()
  const page = DICTIONARY.englishBySlug.get(slug)
  usePageMeta(page ? dictionaryPageMeta(page) : MISSING_META)
  if (!page) return <DictionaryMissing typed={slug} />
  const at = DICTIONARY.english.indexOf(page)
  const before = DICTIONARY.english[at - 1]
  const after = DICTIONARY.english[at + 1]

  return (
    <div className="catalog-page dictionary-catalog dictionary-english-page">
      <header className="catalog-hero band grain">
        <div className="wrap">
          <p className="eyebrow"><Link to="/dictionary">Dictionary</Link><span aria-hidden="true">·</span><span>English to Tongan</span></p>
          <h1 className="display dictionary-english-title">How to say <span>{page.headword}</span> in Tongan</h1>
          <p>{page.answer ? <Segments parts={page.answer.lead} /> : englishPageLead(page)}</p>
        </div>
      </header>
      <div className="wrap catalog-body">
        {page.answer && <Answer answer={page.answer} headword={page.headword} />}
        {page.answer && (
          <header className="dictionary-answer-dictionary">
            <h2 className="catalog-kicker">In the dictionary</h2>
            <p className="dictionary-pointer">{englishPageLead(page)}</p>
          </header>
        )}
        <ul className="dictionary-list">
          {page.entries.map(entry => <EntryRow key={entry.id} entry={entry} />)}
        </ul>
        <SiblingComparison index={DICTIONARY} shown={page.entries} />
        <p className="dictionary-note">Open a Tongan word to see its meanings and any lesson examples. A lesson link applies only to the meaning beside it.</p>
        <Neighbours
          tongan={false}
          previous={before ? { display: before.headword, path: before.path } : null}
          next={after ? { display: after.headword, path: after.path } : null}
        />
      </div>
    </div>
  )
}
