import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import path from 'node:path'

export async function createCards(root, dist, chapters) {
  const directory = path.join(dist, 'social')
  await mkdir(directory, { recursive: true })
  for (const [family, file] of [
    ['Display', 'barlow-condensed/files/barlow-condensed-latin-800-normal'],
    ['Extended', 'barlow-condensed/files/barlow-condensed-latin-ext-800-normal'],
    ['Label', 'inter/files/inter-latin-700-normal'],
  ]) {
    const font = await readFile(path.join(root, 'node_modules/@fontsource', file + '.woff2'))
    if (!GlobalFonts.register(font, family)) throw new Error('Missing card font ' + family)
  }
  const book = await loadImage(path.join(root, 'public/covers/2026-10-19-textured/cover-red-3d.webp'))
  const cards = new Map()
  const entries = [
    ...chapters.map(({ chapter, title }) => ['lessons/' + chapter, 'Lesson ' + chapter, title]),
    ['dictionary', 'Dictionary', 'Find a Tongan word'],
    ['quizzes', 'Quizzes', 'Test your Tongan'],
    ['games', 'Games', 'Play with Tongan words'],
    ['support', 'Membership', 'Explore membership'],
  ]
  const canvas = createCanvas(1200, 630)
  const ctx = canvas.getContext('2d')
  for (const [route, label, title] of entries) {
    ctx.fillStyle = '#fff9ef'
    ctx.fillRect(0, 0, 1200, 630)
    ctx.fillStyle = '#191715'
    ctx.fillRect(0, 0, 1200, 98)
    ctx.font = '700 34px Label'
    ctx.fillStyle = 'white'
    ctx.fillText('Lea Faka-Tonga', 65, 62)
    ctx.font = '700 24px Label'
    ctx.fillText('leafakatonga.org', 905, 59)
    ctx.drawImage(book, 792, 121, 356, 486)
    ctx.fillStyle = '#ab2715'
    ctx.font = '700 30px Label'
    ctx.fillText(label.toUpperCase(), 68, 210)
    ctx.fillRect(68, 545, 100, 9)
    ctx.fillStyle = '#191715'
    let lines
    for (let size = 92; size >= 54; size -= 2) {
      ctx.font = '800 ' + size + 'px Display, Extended'
      lines = ['']
      for (const word of title.split(' ')) {
        const next = (lines.at(-1) + ' ' + word).trim()
        if (ctx.measureText(next).width > 695) lines.push(word)
        else lines[lines.length - 1] = next
      }
      if (lines.length <= 3 && lines.every(line => ctx.measureText(line).width <= 695)) {
        lines.forEach((line, i) => ctx.fillText(line, 64, 245 + size * (i + .84)))
        break
      }
      if (size === 54) throw new Error('Card text overflow on ' + route)
    }
    const png = await canvas.encode('png')
    const hash = createHash('sha256').update(png).digest('hex').slice(0, 12)
    const name = route.replace('/', '-') + '-' + hash + '.png'
    await writeFile(path.join(directory, name), png)
    cards.set('/' + route, { path: '/social/' + name, alt: 'Lea Faka-Tonga · ' + label + ' · ' + title })
  }
  return cards
}
