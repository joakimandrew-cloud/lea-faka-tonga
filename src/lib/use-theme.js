// One source of truth for Light / Dark (UX-03, 2026-09-03).
//
// The theme used to be read, applied and stored entirely inside
// components/Layout.jsx. Every route that renders outside the layout, and
// /lessons is the one a learner passes through most, therefore never saw the
// saved theme at all: a reader in dark mode got a white index every time, with
// no toggle in reach to change it.
//
// The class is now applied once in App, above the router, so every route gets
// it. The tiny store below is what lets the toggle in the layout header and the
// one in the /lessons brand band read and write the same value without either
// page owning it.
import { useEffect, useSyncExternalStore } from 'react'

const KEY = 'theme'
const listeners = new Set()

function readStored() {
  try {
    return localStorage.getItem(KEY) === 'dark'
  } catch {
    // Private windows and blocked site data throw on access, not on read.
    return false
  }
}

let dark = readStored()

export function setDarkTheme(next) {
  dark = next
  try {
    localStorage.setItem(KEY, next ? 'dark' : 'light')
  } catch {
    // The choice still holds for this visit; it just will not be remembered.
  }
  for (const notify of listeners) notify()
}

function subscribe(notify) {
  listeners.add(notify)
  return () => listeners.delete(notify)
}

const currentTheme = () => dark
const serverTheme = () => false

// React rechecks the snapshot when subscribing, including after a toggle
// between a component's first render and its subscription.
export function useTheme() {
  return [useSyncExternalStore(subscribe, currentTheme, serverTheme), setDarkTheme]
}

// Mounted once, above every route, so the saved theme reaches the pages that
// render outside <Layout /> as well as the ones inside it.
export function useThemeEffect() {
  const [value] = useTheme()
  useEffect(() => {
    document.documentElement.classList.toggle('dark', value)
  }, [value])
}
