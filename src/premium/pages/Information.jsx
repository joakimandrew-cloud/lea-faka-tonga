import { Link, useLocation } from 'react-router-dom'
import { information } from '../lib/information.js'
import '../styles/information.css'

export default function Information() {
  const path = useLocation().pathname.replace(/\/+$/, '').toLowerCase()
  const { title, sections } = information[path]
  return (
    <article className="wrap site-info">
      <h1 className="display">{title}</h1>
      {sections.map(([heading, body, label, href]) => (
        <section key={heading}>
          <h2>{heading}</h2>
          <p>{body}</p>
          {href && (href.startsWith('/') ? <Link to={href}>{label}</Link> : <a href={href}>{label}</a>)}
        </section>
      ))}
    </article>
  )
}
