#!/usr/bin/env node
// npm run check:english-answers (plan 2026-12-12-english-answer-pages).
//
// Holds src/premium/data/dictionary-english-answers.json to its rules
// (scripts/lib/english-answers.mjs): every Tongan string printed at the lesson
// or greetings line it cites, no dash in published copy, links that lead
// somewhere. With dist/ present (after npm run build) it also reads the built
// answer pages and their link targets.
//
//   node scripts/check-english-answers.mjs                 the data, and dist/ if it exists
//   node scripts/check-english-answers.mjs --master <dir>  also find each lesson string in the master lessons in <dir>
//   node scripts/check-english-answers.mjs --self-test     plant two faults and confirm both are caught
//
// Exit 0 when nothing is wrong, 1 otherwise.

import fs from 'node:fs'
import path from 'node:path'
import { APP_ROOT, ANSWERS_FILE, loadDictionaryIndex } from './lib/dictionary-data.mjs'
import { answerProblems, readSourceLines } from './lib/english-answers.mjs'
import { answerList } from '../src/premium/lib/dictionary-answers.js'

const args = process.argv.slice(2)
const masterAt = args.indexOf('--master')
const master = masterAt >= 0 ? path.resolve(args[masterAt + 1] || '') : null
const answers = JSON.parse(fs.readFileSync(path.join(APP_ROOT, ANSWERS_FILE), 'utf8'))
const files = readSourceLines(APP_ROOT, answers)

if (args.includes('--self-test')) {
  const planted = JSON.parse(JSON.stringify(answers))
  const first = planted.answers[0].phrases[0]
  const changed = first.tongan.replace(/[aeiouāēīōū]/, (v) => (v === 'a' ? 'o' : 'a'))
  first.tongan = changed
  planted.answers[0].phrases[planted.answers[0].phrases.length - 1].english += ' — planted'
  const problems = answerProblems({ answers: planted, files })
  const letter = problems.some((p) => p.includes(`"${changed}": not printed at`))
  const dash = problems.some((p) => p.includes('a dash in') && p.includes('planted'))
  console.log(`self-test: a changed letter in "${answers.answers[0].phrases[0].tongan}" (now "${changed}") ${letter ? 'is caught' : 'is NOT caught'}; a planted em dash ${dash ? 'is caught' : 'is NOT caught'}`)
  process.exit(letter && dash ? 0 : 1)
}

const dist = path.join(APP_ROOT, 'dist')
const index = loadDictionaryIndex()
const problems = answerProblems({ answers, files, index, master, dist: fs.existsSync(dist) ? dist : null })
const list = answerList(answers)
const phrases = list.reduce((n, a) => n + (a.phrases || []).length, 0)
console.log(`english answers: ${list.length} answer${list.length === 1 ? '' : 's'} (${list.map((a) => a.slug).join(', ')}), ${phrases} phrases; ` +
  `source lines read from ${files.size} file${files.size === 1 ? '' : 's'}; master lessons ${master ? `read from ${master}` : 'not read (pass --master <dir>)'}; ` +
  `built site ${fs.existsSync(dist) ? 'read' : 'not built, not read'}`)
if (problems.length) {
  for (const problem of problems) console.error(`  PROBLEM ${problem}`)
  console.error(`check:english-answers FAILED with ${problems.length} problem${problems.length === 1 ? '' : 's'}`)
  process.exit(1)
}
console.log('check:english-answers OK')
