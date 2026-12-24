import { isRightOption } from '../../lib/exercise-marking.js'

export const EXERCISE_STATE_VERSION = 1
export const EXERCISE_STORAGE_KEY = 'lft-premium-exercises-v1'

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value)

function sourceShape(ex) {
  return {
    version: EXERCISE_STATE_VERSION,
    id: ex.id,
    type: ex.type,
    items: ex.items.map(item => ({
      id: item.id,
      prompt: item.prompt ?? null,
      options: item.options ?? null,
      correct: item.correct ?? null,
      answer: item.answer ?? null,
      ...(item.alsoCorrect ? { alsoCorrect: item.alsoCorrect } : {}),
      ...(item.alsoAnswers ? { alsoAnswers: item.alsoAnswers } : {}),
    })),
  }
}

export function exerciseSignature(ex) {
  return JSON.stringify(sourceShape(ex))
}

export function exerciseKind(ex) {
  if (ex.type === 'matching') return 'matching'
  if (ex.type === 'mcq' && ex.items.every(item => item.options?.length)) return 'mcq'
  return 'reveal'
}

export function emptyExerciseSnapshot(ex) {
  return {
    version: EXERCISE_STATE_VERSION,
    signature: exerciseSignature(ex),
    items: {},
  }
}

function validMcqRecord(item, value) {
  if (!isObject(value) || value.kind !== 'mcq' || !Array.isArray(value.tries) || value.tries.length === 0) return null
  const tries = value.tries
  if (tries.some(tryValue => typeof tryValue !== 'string' || !item.options.includes(tryValue))) return null
  if (new Set(tries).size !== tries.length) return null
  const correctIndex = tries.findIndex(option => isRightOption(item, option))
  if (correctIndex >= 0 && correctIndex !== tries.length - 1) return null
  return { kind: 'mcq', tries: [...tries] }
}

function validRevealRecord(value) {
  if (!isObject(value) || value.kind !== 'reveal' || typeof value.open !== 'boolean') return null
  if (![null, true, false].includes(value.self)) return null
  if (value.self !== null && !value.open) return null
  if (!value.open && value.self === null) return null
  return { kind: 'reveal', open: value.open, self: value.self }
}

function validMatchingRecord(value) {
  if (!isObject(value) || value.kind !== 'matching' || value.matched !== true) return null
  return { kind: 'matching', matched: true }
}

export function validateExerciseSnapshot(ex, value) {
  const empty = emptyExerciseSnapshot(ex)
  if (!isObject(value) || value.version !== EXERCISE_STATE_VERSION || value.signature !== empty.signature || !isObject(value.items)) return empty

  const kind = exerciseKind(ex)
  const items = {}
  for (const item of ex.items) {
    const stored = value.items[item.id]
    if (stored === undefined) continue
    const valid = kind === 'mcq'
      ? validMcqRecord(item, stored)
      : kind === 'matching'
        ? validMatchingRecord(stored)
        : validRevealRecord(stored)
    if (valid) items[item.id] = valid
  }
  return { ...empty, items }
}

// ---------------------------------------------------------------------------
// When a set's text has changed since the answers were saved
// ---------------------------------------------------------------------------

// The letters of a line, without its markup, punctuation, capitals, apostrophe style or stress marks.
const letters = value => String(value ?? '')
  .replace(/\\?[*_]+/g, ' ')
  .replace(/[‘’ʻ`]/g, "'")
  .normalize('NFD').replace(/\u0301/g, '').normalize('NFC')
  .replace(/[.,;:!?"“”()[\]…–-]+/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()
  .toLowerCase()
const loose = value => letters(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '')

// Two wordings of one question share most of their words.
function mostlySame(a, b) {
  const [one, two] = [a, b].map(value => letters(value).split(' ').filter(Boolean))
  const left = [...two]
  const shared = one.filter(word => { const at = left.indexOf(word); if (at < 0) return false; left.splice(at, 1); return true }).length
  return shared * 2 >= (one.length + two.length) * 0.6
}

function carryItem(item, kind, was, record) {
  const sameQuestion = letters(item.prompt) === letters(was.prompt)
  const sameNumber = item.id === was.id
  if (kind !== 'mcq') {
    // The learner marked this against the answer they saw. It stands while that answer does:
    // the same one, or the same one with another right answer added after it.
    if (!sameQuestion && !sameNumber) return null
    const before = letters(was.answer)
    const today = letters(item.answer)
    return before && (today === before || (kind === 'reveal' && today.startsWith(`${before} `))) ? record : null
  }
  if (!sameQuestion && !(sameNumber && mostlySame(item.prompt, was.prompt))) return null
  // The same question with the same choices is marked again by today's key.
  if (!Array.isArray(was.options) || was.options.length !== item.options.length) return null
  const today = option => item.options.find(o => o === option) ?? item.options.find(o => loose(o) === loose(option))
  const choices = was.options.map(today)
  if (new Set(choices).size !== item.options.length || choices.includes(undefined)) return null
  const tries = Array.isArray(record?.tries) ? record.tries.map(today) : []
  const right = tries.findIndex(option => isRightOption(item, option))
  return { kind: 'mcq', tries: right < 0 ? tries : tries.slice(0, right + 1) }
}

/**
 * The saved answers of a set whose text has been corrected since. The saved signature
 * is the old set written out, so each question can be compared with today's: the ones
 * that are still the same question keep their answer, and the others start fresh.
 */
export function carryExerciseSnapshot(ex, value) {
  const empty = emptyExerciseSnapshot(ex)
  if (!isObject(value) || value.version !== EXERCISE_STATE_VERSION || !isObject(value.items)) return empty
  let old
  try { old = JSON.parse(value.signature) } catch { return empty }
  if (!isObject(old) || old.id !== ex.id || !Array.isArray(old.items) || !old.items.every(isObject)) return empty
  const kind = exerciseKind(ex)
  if (exerciseKind({ type: old.type, items: old.items }) !== kind) return empty
  const items = {}
  const used = new Set()
  for (const item of ex.items) {
    const candidates = old.items.filter(was => !used.has(was.id) && value.items[was.id])
    for (const was of [...candidates.filter(c => c.id === item.id), ...candidates.filter(c => c.id !== item.id)]) {
      const record = carryItem(item, kind, was, value.items[was.id])
      if (!record) continue
      items[item.id] = record
      used.add(was.id)
      break
    }
  }
  return validateExerciseSnapshot(ex, { ...empty, items })
}

function browserStorage(storage) {
  if (storage !== undefined) return storage
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

function readRoot(storage) {
  if (!storage) return null
  try {
    const parsed = JSON.parse(storage.getItem(EXERCISE_STORAGE_KEY) || 'null')
    if (!isObject(parsed) || parsed.version !== EXERCISE_STATE_VERSION || !isObject(parsed.sets)) return null
    return parsed
  } catch {
    return null
  }
}

export function readExerciseSnapshot(ex, storage) {
  const target = browserStorage(storage)
  const root = readRoot(target)
  const stored = root?.sets?.[ex.id]
  return isObject(stored) && stored.signature !== exerciseSignature(ex)
    ? carryExerciseSnapshot(ex, stored)
    : validateExerciseSnapshot(ex, stored)
}

export function initialExerciseSnapshot(ex, compact = false, storage) {
  return compact ? emptyExerciseSnapshot(ex) : readExerciseSnapshot(ex, storage)
}

export function writeExerciseSnapshot(ex, snapshot, storage) {
  const target = browserStorage(storage)
  if (!target) return false
  const valid = validateExerciseSnapshot(ex, snapshot)
  const current = readRoot(target)
  const next = {
    version: EXERCISE_STATE_VERSION,
    sets: { ...(current?.sets || {}), [ex.id]: valid },
  }
  try {
    target.setItem(EXERCISE_STORAGE_KEY, JSON.stringify(next))
    return true
  } catch {
    return false
  }
}

export function clearExerciseState(ex, storage) {
  const target = browserStorage(storage)
  if (!target) return false
  const current = readRoot(target)
  if (!current) {
    try {
      target.removeItem(EXERCISE_STORAGE_KEY)
      return true
    } catch {
      return false
    }
  }
  if (!current.sets[ex.id]) return true
  const sets = { ...current.sets }
  delete sets[ex.id]
  try {
    if (Object.keys(sets).length === 0) target.removeItem(EXERCISE_STORAGE_KEY)
    else target.setItem(EXERCISE_STORAGE_KEY, JSON.stringify({ version: EXERCISE_STATE_VERSION, sets }))
    return true
  } catch {
    return false
  }
}

export function exerciseStateFromSnapshot(ex, snapshot) {
  const valid = validateExerciseSnapshot(ex, snapshot)
  const kind = exerciseKind(ex)
  const state = {}
  for (const item of ex.items) {
    const stored = valid.items[item.id]
    if (!stored) continue
    if (kind === 'mcq') {
      const solved = isRightOption(item, stored.tries.at(-1))
      if (solved) state[item.id] = stored.tries.length === 1
    } else if (kind === 'matching') {
      state[item.id] = true
    } else if (stored.self !== null) {
      state[item.id] = stored.self
    }
  }
  return state
}

export function exerciseProgressFromSnapshot(ex, snapshot) {
  return {
    state: exerciseStateFromSnapshot(ex, snapshot),
    total: ex.items.length,
  }
}

export function readExerciseState(ex, storage) {
  return exerciseProgressFromSnapshot(ex, readExerciseSnapshot(ex, storage))
}
