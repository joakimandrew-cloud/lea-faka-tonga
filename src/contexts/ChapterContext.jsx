import { createContext, useContext } from 'react'

export const ChapterContext = createContext()

export function useChapter() {
  const ctx = useContext(ChapterContext)
  if (!ctx) throw new Error('useChapter must be used within ChapterProvider')
  return ctx
}
