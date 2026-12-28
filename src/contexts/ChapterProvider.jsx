import { useCallback, useState } from 'react'
import { ChapterContext } from './ChapterContext'

export function ChapterProvider({ children }) {
  const [chapter, setChapter] = useState(() => {
    const saved = localStorage.getItem('currentChapter')
    return saved ? parseInt(saved, 10) : 1
  })

  const updateChapter = useCallback((n) => {
    const clamped = Math.max(1, Math.min(52, n))
    setChapter(clamped)
    localStorage.setItem('currentChapter', String(clamped))
  }, [])

  return (
    <ChapterContext.Provider value={{ chapter, setChapter: updateChapter }}>
      {children}
    </ChapterContext.Provider>
  )
}
