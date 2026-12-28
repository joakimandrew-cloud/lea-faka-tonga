import { okinafy, looksTongan } from '../lib/okinafy'

// Shared by ExerciseItems, lesson headings and stand-alone exercise previews.
export function renderPromptText(text) {
  const parts = []
  let i = 0
  let key = 0
  while (i < text.length) {
    // Bold
    if (text.startsWith('**', i)) {
      const end = text.indexOf('**', i + 2)
      if (end !== -1) {
        parts.push(<strong key={key++} className="text-[var(--text-strong)] font-semibold">{text.slice(i + 2, end)}</strong>)
        i = end + 2
        continue
      }
    }
    // Italic (Tongan) — normalized to the real fakauʻa at render time and
    // tagged lang="to" when the span is genuinely Tongan (fixes #3/#6).
    if (text[i] === '*') {
      const end = text.indexOf('*', i + 1)
      if (end !== -1) {
        const tongan = okinafy(text.slice(i + 1, end))
        parts.push(
          <span key={key++} className="font-tongan italic" lang={looksTongan(tongan) ? 'to' : undefined}>{tongan}</span>
        )
        i = end + 1
        continue
      }
    }
    // Plain chunk up to next marker
    const next = text.indexOf('*', i)
    const chunk = next === -1 ? text.slice(i) : text.slice(i, next)
    if (chunk) parts.push(<span key={key++}>{chunk}</span>)
    i = next === -1 ? text.length : next
  }
  return parts
}

// Fisher–Yates shuffle (matching right-hand column). Runtime randomness only.
export function shuffle(arr) {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
