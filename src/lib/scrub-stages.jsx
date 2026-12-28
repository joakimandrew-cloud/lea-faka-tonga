import { BASE, cells } from './hero-data.jsx'
import { MessageInner } from './hero-cells.jsx'
import { CLIPS } from './scrub-clip-data.js'

export function HeroStage({ variantIndex, env }) {
  const cell = cells[variantIndex]
  const file = env.portrait && cell.fileMobile ? cell.fileMobile : cell.file
  return (
    <div className={`hl-stage${env.portrait ? ' is-portrait' : ''}`}>
      <span className="hl-stage-stripe" aria-hidden="true" />
      <div className="hl-cell hl-cx-grammardive hl-scrub">
        <div className={`hl-cell-layer hl-cell-message${cell.messageTextOnly ? ' is-textonly' : ''}`}>
          <MessageInner cell={cell} style="grammardive" running={true} />
        </div>
        <div className="hl-cell-layer hl-cell-preview">
          <video key={file} className="hl-video" muted playsInline preload="auto" poster={`${BASE}${file}-poster.jpg`}>
            <source src={`${BASE}${file}.mp4`} type="video/mp4" />
          </video>
        </div>
      </div>
    </div>
  )
}

export function ClipStage({ variantIndex }) {
  const clip = CLIPS[variantIndex]
  return (
    <div className="hl-stage" style={{ background: '#000', display: 'grid', placeItems: 'center' }}>
      <video key={clip.id} className="hl-video" muted playsInline preload="auto" style={{ width: '100%', height: '100%', objectFit: 'contain' }}>
        <source src={`${BASE}clips/${clip.id}.mp4`} type="video/mp4" />
      </video>
    </div>
  )
}
