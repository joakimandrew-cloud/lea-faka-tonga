import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { okinafy } from '@app/lib/okinafy.js'
import { clipFor, playClip, stopClip } from '../../lib/lesson-audio.js'
import '../../styles/lesson-audio.css'

/** The lesson whose clips the buttons play. Outside a lesson page there are none. */
// eslint-disable-next-line react-refresh/only-export-components
export const LessonAudio = createContext(null)

/** The listen button for one Tongan phrase. It renders nothing when the phrase has no clip. */
export default function Say({ text }) {
  const src = clipFor(useContext(LessonAudio), text)
  return src ? <SayButton key={src} src={src} text={text} /> : null
}

function SayButton({ src, text }) {
  const [state, setState] = useState('idle')
  const report = useRef(null)
  useEffect(() => () => stopClip(report.current), [])
  const play = () => {
    report.current = next => setState(next)
    playClip(src, report.current)
  }
  const failed = state === 'failed'
  return (
    <button type="button" className="say" data-state={state} onClick={play}
      aria-label={`${failed ? 'Audio did not play. Try again' : 'Listen'}: ${okinafy(text)}`}
      title={failed ? 'Audio did not play. Try again.' : undefined}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />
        {failed ? <path d="m16 9.5 5 5m0-5-5 5" /> : <><path d="M15.5 9a4.2 4.2 0 0 1 0 6" /><path className="say-far" d="M18.3 6.3a8 8 0 0 1 0 11.4" /></>}
      </svg>
    </button>
  )
}
