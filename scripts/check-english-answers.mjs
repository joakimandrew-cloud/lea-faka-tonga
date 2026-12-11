#!/usr/bin/env node
// npm run check:english-answers (plan 2026-12-12-english-answer-pages).
//
// Holds src/premium/data/dictionary-english-answers.json to its rules
// (scripts/lib/english-answers.mjs): every Tongan string printed at the lesson
// or greetings line it cites, no Tongan outside its marks, no blank or dashed
// copy, links that lead somewhere. With dist/ present (after npm run build) it
// also reads each built answer section and its link targets.
//
//   node scripts/check-english-answers.mjs                       the data, and dist/ if it exists
//   node scripts/check-english-answers.mjs --master <dir>        also find each lesson string in the master lessons in <dir>
//   node scripts/check-english-answers.mjs --release --master <dir> --slugs a,b
//        the check before anything goes live: dist/, the master lessons and
//        --slugs are required, and the answers must be exactly that set
//   node scripts/check-english-answers.mjs --site <base URL> --master <dir> --slugs a,b
//        the same section check on a served site (the test site, or the live one
//        after a deploy): each answer page, link target and cited lesson is
//        fetched as raw HTML before any script runs, and anything but status 200
//        counts as a missing page
//   node scripts/check-english-answers.mjs --self-test           plant every fault and confirm each is caught
//
// Exit 0 when nothing is wrong, 1 otherwise.

import fs from 'node:fs'
import path from 'node:path'
import { APP_ROOT, ANSWERS_FILE, loadDictionaryIndex } from './lib/dictionary-data.mjs'
import { answerProblems, distReader, masterDrift, plantedFaults, readSourceLines } from './lib/english-answers.mjs'
import { answerList } from '../src/premium/lib/dictionary-answers.js'

const args = process.argv.slice(2)
const value = (flag) => { const at = args.indexOf(flag); return at >= 0 ? args[at + 1] || '' : null }
const master = value('--master') ? path.resolve(value('--master')) : null
const release = args.includes('--release')
const slugs = value('--slugs')
const answers = JSON.parse(fs.readFileSync(path.join(APP_ROOT, ANSWERS_FILE), 'utf8'))
const files = readSourceLines(APP_ROOT, answers)
const dist = path.join(APP_ROOT, 'dist')
const built = fs.existsSync(path.join(dist, 'index.html'))
const site = value('--site')
let readPage = built ? distReader(dist) : null
if (site) {
  // Fetch every page the check will read, then serve them from memory.
  const list = answerList(answers)
  const routes = new Set(list.flatMap((answer) => [
    `/dictionary/english/${answer.slug}`,
    ...(answer.links || []).map((item) => item.to),
    ...(answer.phrases || []).flatMap((p) => p.sources || []).map((s) => /^book\/Chapter-(\d{2})/.exec(s)).filter(Boolean).map((m) => `/lessons/${Number(m[1])}`),
  ].filter((to) => typeof to === 'string' && to.startsWith('/'))))
  const pages = new Map()
  for (const to of routes) {
    const response = await fetch(new URL(to, site), { redirect: 'manual' }).catch(() => null)
    pages.set(to, response && response.status === 200 ? await response.text() : null)
    if (!response || response.status !== 200) console.error(`  ${to}: ${response ? `status ${response.status}` : 'no response'}`)
  }
  readPage = (to) => pages.get(to) ?? null
}

if (args.includes('--self-test')) {
  const index = loadDictionaryIndex()
  const clean = answerProblems({ answers, files, index, readPage })
  let missed = 0
  console.log(`self-test: the data as it stands ${clean.length ? `has ${clean.length} problem(s)` : 'passes'}${readPage ? ', built site read' : ', no built site (the built-page faults are skipped)'}`)
  for (const fault of plantedFaults(answers, readPage)) {
    const problems = answerProblems({ answers: fault.answers, files: readSourceLines(APP_ROOT, fault.answers), index, readPage: fault.readPage || readPage })
    const caught = problems.length > clean.length
    if (!caught) missed++
    console.log(`  ${caught ? 'caught ' : 'MISSED '} ${fault.name}${caught ? `: ${problems.find((p) => !clean.includes(p))}` : ''}`)
  }
  console.log(missed ? `self-test FAILED: ${missed} fault(s) not caught` : 'self-test OK: every planted fault is caught')
  process.exit(missed || clean.length ? 1 : 0)
}

const problems = []
if (release && !built) problems.push('--release needs the built site: run npm run build first')
if (site && !master) problems.push('--site needs --master <folder of the master lessons>')
if ((release || site) && (slugs === null || !slugs.split(',').some((s) => s.trim()))) problems.push(`${release ? '--release' : '--site'} needs --slugs <the exact list of answer pages>`)
if (release && !master) problems.push('--release needs --master <folder of the master lessons>')
const index = loadDictionaryIndex()
problems.push(...answerProblems({ answers, files, index, master, readPage }))
const list = answerList(answers)
if (slugs !== null) {
  const want = slugs.split(',').map((s) => s.trim()).filter(Boolean).sort()
  const got = list.map((a) => a.slug).sort()
  if (want.join(',') !== got.join(',')) problems.push(`the answers are ${got.join(', ') || 'none'}; --slugs asked for exactly ${want.join(', ') || 'none'}`)
}
const phrases = list.reduce((n, a) => n + (a.phrases || []).length, 0)
console.log(`english answers: ${list.length} answer${list.length === 1 ? '' : 's'} (${list.map((a) => a.slug).join(', ')}), ${phrases} phrases with replies; ` +
  `source lines read from ${files.size} file${files.size === 1 ? '' : 's'}; master lessons ${master ? `read from ${master}` : 'not read (pass --master <dir>)'}; ` +
  `${site ? `pages fetched from ${site}` : `built site ${built ? 'read' : 'not built, not read'}`}${release ? '; release check' : ''}`)
const drift = masterDrift({ answers, files, master })
if (drift.length) console.log(`notice: ${drift.length} cited lesson line${drift.length === 1 ? '' : 's'} read differently in the master; check the English against the master's version: ${drift.join(', ')}`)
if (problems.length) {
  for (const problem of problems) console.error(`  PROBLEM ${problem}`)
  console.error(`check:english-answers FAILED with ${problems.length} problem${problems.length === 1 ? '' : 's'}`)
  process.exit(1)
}
console.log('check:english-answers OK')
