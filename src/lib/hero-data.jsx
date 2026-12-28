// Shared hero copy, assets and owner-tuned timing.
export const BASE = import.meta.env.BASE_URL
export const BOOK_PDF = `${BASE}downloads/Lea-Faka-Tonga.pdf`
export const BOOK_EPUB = `${BASE}downloads/Lea-Faka-Tonga.epub`

export const MESSAGE_MS = 2600   // beat 1: the message + its animation
export const PREVIEW_MS = 4400   // beat 2: the live-app preview clip

// How long the message beat holds before diving. On phones the tall stage left the
// message lingering on a near-static white card (owner 2026-06-22), so trim the dwell —
// hardest on the text-only beat (no stagger to wait for), gentler on the spec beats but
// never shorter than the tile stagger needs to finish (~1.3s). Desktop is unchanged.
export function messageMsFor(cell, portrait) {
  const base = cell.messageMs ?? MESSAGE_MS
  if (!portrait) return base
  return Math.max(Math.round(base * 0.82), cell.messageTextOnly ? 1050 : 1300)
}

// Preview clips play at half speed (owner 2026-06-22) so the scroll-through and every
// demo read calmly — each preview then lasts ~2× as long. The auto-advance window scales
// by 1/PREVIEW_RATE (see Landing) so the slowed clip still plays through fully.
export const PREVIEW_RATE = 0.5

export const lead = {
  eyebrow: 'Free preview',
  headline: <>Find your<br /><span className="accent">Tongan</span>.</>,
  sub: 'Apps give you a handful of words you forget. This teaches you Tongan, every rule explained, in order, beginner to fluent. Every lesson is free right now, no signup.',
}

// Each cell carries a desktop (landscape) + mobile (portrait) preview clip,
// a marketing headline (Kinetic/Dive animate the `kin` word-list version of it),
// and a `grammar` key naming its grammar micro-animation for the Grammar style.
// The Read preview dives into Chapter 2 (the tense-marker chapter), so its beat
// (swap the marker, change the tense) lands on the page that explains that rule.
export const cells = [
  {
    id: 'feat-read', file: 'feat-read', fileMobile: 'feat-read-mobile', anim: 'reveal', grammar: 'tense', previewTitle: 'Read the whole book',
    // Message DESCRIBES what "explained" means (the rule · the why · examples) — it does NOT
    // re-animate the tense-marker table (owner 2026-06-22): the real-app dive lands on that table
    // AND the actual plain-English explanation. Shorter intro + longer preview so the dive can hold
    // on the explanation (kuo-vs-naʻa), then the table, then a beat of the practice.
    messageMs: 1750, previewMs: 5300, previewMsMobile: 6500, rate: 0.75, diveDesktop: 1400,  // owner-tuned via /scrub 2026-06-23. Desktop clip re-rendered with the first lesson pause trimmed (pans away ~1.54s = scrubber 3.8s; 6.38→5.31s); previewMs is per-viewport so the untouched 6.5s mobile clip isn't cut. intro 1600→1750, speed ½→0.75×, dive 1300→1400 (desktop).
    eyebrow: 'Real lessons, not word lists',
    headline: <>Every rule,<br /><span className="accent">explained</span>.</>,
    kin: [{ t: 'Every' }, { t: 'rule,' }, { t: 'explained', accent: true, fx: 'stamp' }],
  },
  {
    id: 'feat-sentence', file: 'feat-sentence', fileMobile: 'feat-sentence-mobile', anim: 'sentence', grammar: 'sentence', previewTitle: 'Build your own sentences',
    // owner-tuned via /scrub 2026-06-23: intro 1700->1750, speed 1/2->0.85x, and the preview
    // now plays the clip through EXACTLY ONCE so it never reaches the loop the owner saw "just after 7s".
    // previewMs is per-viewport content-ms, held just under each clip's real length, so the window
    // (previewMs / rate) advances a beat before the clip would repeat: desktop clip 5.65s -> ~8.3s
    // total, mobile clip 5.40s -> ~7.7s. (A hard 7.0s end would need ~1.08x, i.e. faster than real time.)
    messageMs: 1750, previewMs: 5600, previewMsMobile: 5350, rate: 0.85,
    eyebrow: 'Your own grammar lab',
    headline: <>Swap a word,<br />watch the meaning <span className="accent">change</span>.</>,
    kin: [{ t: 'Swap' }, { t: 'a' }, { t: 'word,' }, { t: 'watch' }, { t: 'the' }, { t: 'meaning' }, { t: 'change', accent: true, fx: 'swap' }],
  },
  {
    id: 'feat-drills', file: 'feat-drills', fileMobile: 'feat-drills-mobile', anim: 'drills', grammar: 'drills', previewTitle: 'Practice as you go',
    // Message is TEXT-ONLY (no recreated mini-animation, owner 2026-06-22): the real-app
    // montage of wrong→why moments across different exercises carries the illustration.
    // Shorter intro (headline reads fast) + longer preview so the montage can play.
    // owner-tuned via /scrub 2026-06-23: intro 1500->1150, speed 1/2->0.7x. previewMs is per-viewport
    // (desktop 5000 / mobile 4950) so the window (previewMs / rate) advances ~80ms before the ~5.06s
    // montage would loop: it plays through exactly once. Desktop cell ~8.3s, mobile ~8.1s.
    messageTextOnly: true, messageMs: 1150, previewMs: 5000, previewMsMobile: 4950, rate: 0.7,
    eyebrow: 'Practice that teaches',
    headline: <>Every wrong answer<br />shows you <span className="accent">why</span>.</>,
    kin: [{ t: 'Every' }, { t: 'wrong', fx: 'strike' }, { t: 'answer' }, { t: 'shows' }, { t: 'you' }, { t: 'why', accent: true, fx: 'pulse' }],
  },
  {
    id: 'feat-quiz', file: 'feat-quiz', fileMobile: 'feat-quiz-mobile', anim: 'reveal', grammar: 'quiz', previewTitle: 'Test yourself',
    // shorter intro (the QuizSpec describes the quiz fast), longer preview so the clip
    // can play TWO questions — Q1 right, Q2 wrong — within the cell's total ~7s.
    // owner-tuned via /scrub 2026-06-23: speed 1/2->0.9x (intro kept at 1300). The 5.76s clip plays once
    // in ~6.4s at 0.9x; previewMs per-viewport (desktop 5700 / mobile 5650) advances ~60ms before it would
    // loop, so both questions (Q1 right, Q2 wrong) play through once. Cell ~7.6s. (0.75x would have been ~9s.)
    messageMs: 1300, previewMs: 5700, previewMsMobile: 5650, rate: 0.9,
    eyebrow: 'Quizzes that teach',
    headline: <>Test <span className="accent">yourself</span>.</>,
    kin: [{ t: 'Test' }, { t: 'yourself', accent: true, fx: 'grow' }],
  },
  {
    id: 'feat-vocab', file: 'feat-vocab', fileMobile: 'feat-vocab-mobile', anim: 'reveal', grammar: 'flip', previewTitle: 'Practice the vocabulary',
    // Message DESCRIBES the three ways to study a lesson's words (Table · Flip cards · a
    // dedicated Vocab section) — it does NOT act out a flip (owner 2026-06-22). The real-app
    // clip below carries the flipping. Shorter intro + longer preview so the clip can play
    // table → Cards → card-only flip → next card → Tongan-first→English-first.
    // owner-tuned via /scrub 2026-06-23: intro 1600->1300, speed 1/2->0.9x. This is the longest clip
    // (5.91s), so at 0.9x it plays once in ~6.5s; previewMs per-viewport (desktop 5850 / mobile 5800)
    // advances ~65ms before it would loop, so the full deck plays through once. Cell ~7.8s.
    messageMs: 1300, previewMs: 5850, previewMsMobile: 5800, rate: 0.9,
    eyebrow: 'Vocabulary, your way',
    headline: <>Learn the words,<br />your <span className="accent">way</span>.</>,
    kin: [{ t: 'Learn' }, { t: 'the' }, { t: 'words,' }, { t: 'your' }, { t: 'way', accent: true, fx: 'flip' }],
  },
]
