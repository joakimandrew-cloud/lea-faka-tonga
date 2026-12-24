/** Tap-to-match. An item's `alsoAnswers` are pairs its key allows as well. */
import { useState } from 'react'
import { Md } from './Blocks.jsx'

function shuffle(items) {
  const next = [...items]
  for (let index = next.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1))
    ;[next[index], next[other]] = [next[other], next[index]]
  }
  return next
}

export function MatchingItems({ items, matchedIds, onChange }) {
  const [rights, setRights] = useState(() => shuffle(items.map(item => ({ id: item.id, answer: item.answer }))))
  const [selected, setSelected] = useState(null)
  const [wrong, setWrong] = useState(null)
  // Which right-hand line each matched line took. A pair restored from saved work took its own.
  const [taken, setTaken] = useState(() => Object.fromEntries(matchedIds.map(id => [id, id])))
  const matched = new Set(matchedIds)
  const used = new Set(matchedIds.map(id => taken[id] ?? id))
  const fits = (left, right) => left === right || (items.find(item => item.id === left)?.alsoAnswers ?? []).includes(items.find(item => item.id === right)?.answer)
  const chooseLeft = id => {
    if (matched.has(id)) return
    setWrong(null)
    setSelected(value => (value === id ? null : id))
  }
  const chooseRight = id => {
    if (!selected || used.has(id)) return
    if (fits(selected, id)) {
      setSelected(null)
      setWrong(null)
      setTaken(current => ({ ...current, [selected]: id }))
      onChange([...new Set(matched).add(selected)])
    } else {
      setWrong(id)
      setSelected(null)
    }
  }
  const reset = () => {
    setSelected(null)
    setWrong(null)
    setTaken({})
    setRights(shuffle(items.map(item => ({ id: item.id, answer: item.answer }))))
    onChange([])
  }
  return (
    <div className="match">
      <div className="match-head">
        <span role="status">{matched.size} of {items.length} matched</span>
        <button type="button" onClick={reset}>Reset</button>
      </div>
      <div className="match-grid">
        <div>
          {items.map(item => (
            <button type="button" key={item.id} disabled={matched.has(item.id)} aria-pressed={selected === item.id} className={`match-cell ${selected === item.id ? 'is-selected' : ''} ${matched.has(item.id) ? 'is-matched' : ''}`} onClick={() => chooseLeft(item.id)}>
              <Md text={item.prompt} />
            </button>
          ))}
        </div>
        <div>
          {rights.map(item => (
            <button type="button" key={item.id} disabled={used.has(item.id)} className={`match-cell ${used.has(item.id) ? 'is-matched' : ''} ${wrong === item.id ? 'is-wrong' : ''}`} onClick={() => chooseRight(item.id)} onAnimationEnd={() => { if (wrong === item.id) setWrong(null) }}>
              <Md text={item.answer} />
            </button>
          ))}
        </div>
      </div>
      {matched.size === items.length && <p className="match-done">All matched.</p>}
    </div>
  )
}
