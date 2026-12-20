import { CONTACT_EMAIL } from './contact.js'
// Public offer. The item was checked on Buy Me a Coffee on 30 September 2026:
// fixed at US$35, no amount field (Member-Records.md, the item check). A future membership
// promise, not an access gate on today's preview.
export const LIFETIME_MEMBERSHIP_URL = 'https://buymeacoffee.com/leafakatonga/e/549116'
export const LIFETIME_MEMBERSHIP_NAME = 'Lifetime membership'
export const LIFETIME_PRICE_NOW = 'US$35'
export const LIFETIME_PRICE_AFTER_AUDIO = 'US$99'
export const AUDIO_MEMBERSHIP_NOTICE = 'The website will move to paid membership once audio is added to every Tongan example, including sentences and exercises. From then on, Lifetime membership will cost US$99.'
export const LIFETIME_MEMBERSHIP_NOTICE = 'Lifetime membership is a one-time donation of US$35 now, and it includes the audio.'
export const LIFETIME_PRICE_NOTICE = 'Lifetime membership is US$35 now and US$99 once the website has audio on every Tongan example, including sentences and exercises.'
export const EXISTING_SUPPORTER_NOTICE = 'Already promised lifetime access? It stays yours, including the audio.'
export const MEMBERSHIP_RECORD_NOTICE = 'Buy Me a Coffee keeps a record of your payment, and that record is what shows you are a member. The email you give at checkout is how we contact you and how we match your payment, so use one you will keep. There is no account to sign in to.'
// The recovery address and the process below are proposed preview copy awaiting
// Andrew's confirmation (Member-Records.md, the route and process sections); the process has not been
// tried. The address is written once here and the sentence is built from it, so
// changing the address is this one edit (plus the Buy Me a Coffee item text).
export const MEMBERSHIP_RECOVERY_EMAIL = CONTACT_EMAIL
export const MEMBERSHIP_RECOVERY_BEFORE = 'If the email you used at checkout changes, write to '
export const MEMBERSHIP_RECOVERY_AFTER = ' from the address you use now. Include the email you used at checkout, even if you can no longer open it, the name you gave, roughly when you paid, the amount, and the Buy Me a Coffee receipt or its transaction ID if you still have it. We look for your payment with those details and reply to your new address.'
export const MEMBERSHIP_RECOVERY_NOTICE = MEMBERSHIP_RECOVERY_BEFORE + MEMBERSHIP_RECOVERY_EMAIL + MEMBERSHIP_RECOVERY_AFTER

export const FREE_PREVIEW_AUDIO_NOTICE = 'We’re working on adding audio to every Tongan example. Once it’s complete, lifetime website membership will cost US$99.'

const PREVIEW_SECTIONS = new Set(['/lessons', '/quizzes', '/drills', '/games', '/cards', '/sentence-builder', '/terminal-build', '/topics', '/charts', '/alphabet', '/greetings'])

export function previewNoticeMode(pathname, bespokePaths = []) {
  const path = pathname.replace(/\/$/, '') || '/'
  // The dictionary, its word pages and its English pages, and the word lists.
  if (path === '/dictionary' || path.startsWith('/dictionary/') || path === '/word-lists') return 'dictionary'
  if (PREVIEW_SECTIONS.has(path) || bespokePaths.includes(path)) return 'course'
  const lesson = path.match(/^\/(?:lessons|quizzes)\/(\d+)$/)
  if (lesson && Number(lesson[1]) >= 1 && Number(lesson[1]) <= 52) return 'course'
  if (/^\/drill\/[^/]+$/.test(path) || /^\/grammar\/[^/]+$/.test(path)) return 'course'
  return null
}
