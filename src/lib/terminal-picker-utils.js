/**
 * terminal-picker-utils — non-component helpers shared by the terminal-style
 * sentence builders (TerminalPicker.jsx and the SentenceBuilder/TerminalBuilder
 * pages). Kept out of the .jsx component file so React Fast Refresh stays happy
 * (a component module should export only components).
 */

import { useEffect, useState } from 'react'

// Touch-primary detection for swapping the inline drum-roller for a
// tap-first dropdown picker on phones/tablets. Uses pointer/hover media
// queries rather than a viewport-width breakpoint — a wide iPad still
// needs the tap flow, and a narrow desktop window shouldn't. SSR-safe
// default is false (desktop) since window is only read inside useEffect.
export function useIsTouchPrimary() {
  const [isTouch, setIsTouch] = useState(false)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(hover: none) and (pointer: coarse)')
    const update = () => setIsTouch(mq.matches)
    update()
    mq.addEventListener?.('change', update)
    return () => mq.removeEventListener?.('change', update)
  }, [])
  return isTouch
}

// The builder's "what to pick next" line for a focused extension tab. Extension
// labels come from the grammar graph and already begin with "Add", sometimes
// with a hint in brackets: "Add verb or adjective", "Add time word (when)".
// Labels that are not an "Add …" instruction return null, and the caller falls
// back to its general line.
const NO_ARTICLE = /^(a|another|emphasis|transport|please|fie|lava ʻo|leva|faʻa|ai pē|pē)(?=\s|$)/

export function extensionPrompt(label) {
  const what = /^add\s+(.+)$/i.exec(label.replace(/\s*\(.*\)$/, ''))?.[1]
  if (!what || what === 'whose') return null
  if (NO_ARTICLE.test(what)) return `Add ${what}, or finish`
  return `Add ${/^[aeiou]/i.test(what) ? 'an' : 'a'} ${what}, or finish`
}

// The confirmation row under an extension tab. A label that is already an
// instruction ("Add verb", "Say how many") is kept; anything else gets "add".
function confirmText(label) {
  return /^(add|ask|pick|say)\s/i.test(label)
    ? label[0].toLowerCase() + label.slice(1)
    : `add ${label.toLowerCase()}`
}

// ── Split an "Add more" group into per-POS tab pills ─────────────────────
//
// The engine's `extensions` / `mixed` phases bundle terminators (. ?) and
// extension items (+ verb, + adverb, + ki he place, …) into one group
// labelled "Add more". That rendered as a single pill with a long list of
// `+ …` rows, which reads like the old "+ Add More" button rather than a
// part-of-speech tab row.
//
// This transform flattens that group: terminators become a "Finish" tab
// and each extension becomes its own tab pill whose only item is a
// confirmation row. `type` + `id` on the item are preserved so the parent's
// confirmSelection still routes to `pickExtension` / `pickTerminator`.
// Groups without any extension items (plain word groups, "Finish", "Done")
// pass through unchanged.
export function expandAddMoreGroup(groups) {
  const result = []
  for (const group of groups) {
    const hasExtensions = group.items.some(it => it.type === 'extension')
    if (!hasExtensions) {
      result.push(group)
      continue
    }
    const terminators = group.items.filter(it => it.type === 'terminator')
    const extensions = group.items.filter(it => it.type === 'extension')
    if (terminators.length > 0) {
      result.push({ label: 'Finish', items: terminators })
    }
    for (const ext of extensions) {
      const tabLabel = ext.display.replace(/^\+\s*/, '')
      result.push({
        label: tabLabel,
        items: [{
          type: 'extension',
          id: ext.id,
          display: confirmText(tabLabel),
          hint: ext.hint || '',
        }],
      })
    }
  }
  return result
}
