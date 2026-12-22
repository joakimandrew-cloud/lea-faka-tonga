import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer } from 'vite'

// The homepage as rebuilt on 2026-11-17 and 2026-12-04: four sentence rows whose Tongan is the film data's own, six stages that
// match the course map's data, practice links that go where their lines say, nothing that moves, and one road to Lesson 1.
// Since 2026-12-12 (mobile Batch 2) the stages open to their lessons, phones open on Lesson 1's sentence, and the main button resumes
// for a returning learner; these tests render the page as a first visit, and src/premium/test/resume.test.js holds the rule itself.
const viteOptions = { configFile: 'vite.config.js', server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' }
const text = html => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').trim()

async function withHome(run) {
  const server = await createServer(viteOptions)
  try {
    const { default: Home } = await server.ssrLoadModule('/src/premium/pages/Home.jsx')
    const html = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(Home)))
    await run(html, server)
  } finally {
    await server.close()
  }
}

test('every sentence row prints a sentence from the film data, word for word, with its English', async () => {
  await withHome(async (html, server) => {
    const { default: DATA } = await server.ssrLoadModule('/src/data/sentence-frame-data.js')
    const rows = html.split('</ol>')[0].split('class="home-rows__row"').slice(1)
    assert.equal(rows.length, 4, 'four rows')
    for (const item of rows) {
      const words = [...item.matchAll(/class="home-slides__word">([^<]+)</g)].map(match => match[1])
      const sentence = words.join(' ')
      const row = DATA.frame.rows.find(entry => entry.text === sentence)
      assert.ok(row, `"${sentence}" is a row of the film data`)
      assert.ok(text(item).includes(text(row.english)), `the English of "${sentence}" is the data's`)
      assert.ok(text(item).includes(`Lesson ${row.lesson} · ${DATA.titles[row.lesson]}`), 'the row names the lesson the sentence is from')
    }
  })
})

test('the six stages are the course map\'s own names and lesson ranges', async () => {
  await withHome(async (html, server) => {
    const { HOME_STAGES } = await server.ssrLoadModule('/src/premium/lib/home-stages.js')
    const { default: BLOOM } = await server.ssrLoadModule('/src/data/sentence-bloom-data.js')
    assert.deepEqual(HOME_STAGES, BLOOM.course.groups.map(group => ({ name: group.name, first: group.lessons[0], last: group.lessons.at(-1) })))
    for (const stage of HOME_STAGES) assert.ok(text(html).includes(`${stage.name} Lessons ${stage.first} to ${stage.last}`))
  })
})

test('every stage starts closed and the stages list all 52 lessons once, in order, under the course\'s own titles', async () => {
  await withHome(async (html, server) => {
    const { default: chapters } = await server.ssrLoadModule('/src/data/chapters.json')
    const stages = html.split('class="home-stages__list"')[1].split('Browse all 52 lessons')[0]
    assert.equal((stages.match(/<details class="home-stages__stage">/g) || []).length, 6, 'six stages, none open')
    const links = [...stages.matchAll(/<a href="([^"]+)"[^>]*>(.*?)<\/a>/g)].map(match => [match[1], text(match[2])])
    assert.deepEqual(links, chapters.map(chapter => [`/lessons/${chapter.chapter}`, `${chapter.chapter} ${chapter.title}`]))
    assert.ok(text(html).includes('Every lesson has worked examples, exercises and a 10-question quiz.'))
  })
})

test('the phone opening is Lesson 1\'s own sentence with its parts named, and the page closes on one heading and one button', async () => {
  await withHome(async html => {
    const opening = html.split('class="wr-home__hero-sentence"')[1].split('<div class="wr-home__hero-action"')[0]
    assert.equal(text(opening.slice(1)), 'Tense marker Naʻá Pronoun ke Verb kai. You ate.')
    const closing = html.split('class="learning-paths"')
    assert.equal(closing.length, 2)
    assert.equal(text(closing[1].slice(closing[1].indexOf('>') + 1)), 'Learn Tongan, step by step. Start Lesson 1, free → All 52 lessons are open during the free preview.')
    assert.equal((closing[1].match(/<a /g) || []).length, 1, 'the footer below lists the pages, so the closing section lists none')
    assert.equal(html.split('there is no release date yet').length, 2, 'the audio has no date, said once')
    assert.ok(html.indexOf('there is no release date yet') > html.indexOf('class="wr-home__access"') && html.indexOf('there is no release date yet') < html.indexOf('class="learning-paths"'), 'and said where membership is sold')
  })
})

test('the practice links go where their lines say', async () => {
  await withHome(async (html, server) => {
    const links = [...html.matchAll(/<a class="home-practice__card" href="([^"]+)"[^>]*>(.*?)<\/a>/g)].map(match => [match[1], text(match[2])])
    assert.deepEqual(links, [
      ['/drill/tense-swap', 'Drills Change the tense of a Lesson 2 sentence. Try a drill ›'],
      ['/quizzes/1', 'Quizzes Answer 10 questions on Lesson 1. Try the Lesson 1 quiz ›'],
      ['/cards?lesson=1', 'Flip cards Turn over the words from Lesson 1. Try the flip cards ›'],
    ])
    const { default: quizzes } = await server.ssrLoadModule('/src/data/quizzes.json')
    const { ALL_EXAMPLES } = await server.ssrLoadModule('/src/premium/data/tense-swap.js')
    assert.equal(quizzes['1'].questions.length, 10, 'the Lesson 1 quiz has ten questions')
    assert.equal(ALL_EXAMPLES[0].minChapter, 2, 'the drill opens on a Lesson 2 sentence')
  })
})

test('the page has no film, no slides, no moving preview and no em dash, and opens and ends on Lesson 1', async () => {
  await withHome(async html => {
    assert.doesNotMatch(html, /wr-home__film|wr-home__coursemap|practice-showcase|home-pattern-band|aria-roledescription="carousel"/)
    assert.doesNotMatch(html, /—/)
    const buttons = [...html.matchAll(/<a class="wr-home__button wr-home__button--primary wr-home__button--go" href="([^"]+)"/g)].map(match => match[1])
    assert.deepEqual(buttons, ['/lessons/1', '/lessons/1'], 'the opening button and the closing one, both to Lesson 1')
    assert.doesNotMatch(html, /Welcome back|wr-home__other-ways/)
    assert.equal((html.match(/name="home-colour"/g) || []).length, 4, 'the four colour choices remain')
  })
})

test('the book shown is the lighter file in every colour, and it opens the approved original', async () => {
  await withHome(async (html, server) => {
    const { HOME_COLOURS } = await server.ssrLoadModule('/src/premium/lib/home-colours.js')
    assert.equal(HOME_COLOURS.length, 4)
    for (const { id, cover, original } of HOME_COLOURS) {
      assert.equal(cover, `/covers/2026-10-19-textured/home-v2/${id}.webp`)
      assert.equal(original, `/covers/2026-10-19-textured/cover-${id}-3d.webp`)
    }
    assert.match(html, /<a [^>]*href="[^"]*cover-red-3d.webp"[^>]*aria-label="View the full-size red book cover"[^>]*><img /)
    assert.match(html, /<img src="[^"]*home-v2\/red.webp"/)
    assert.doesNotMatch(html, /home-v1/)
  })
})
