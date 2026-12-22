export const HOME_COLOUR_STORAGE_KEY = 'lft-home-colour'
export const DEFAULT_HOME_COLOUR = 'red'

// The page shows a lighter file at the original's full pixel size, and a click opens the approved original (Andrew, 2026-12-22).
// The home-v1 copies, resized in advance, are not used: they lost paper grain and fine line on high-density screens.
// Made with cwebp 1.6.0: -q 95 -m 6 -sharp_yuv -alpha_q 100, no resizing.
const coverSources = id => ({
  original: `/covers/2026-10-19-textured/cover-${id}-3d.webp`,
  cover: `/covers/2026-10-19-textured/home-v2/${id}.webp`,
})

export const HOME_COLOURS = Object.freeze([
  {
    id: 'red',
    label: 'Red',
    ...coverSources('red'),
    width: 1129,
    height: 1541,
    alt: 'The red Lea Faka-Tonga book, shown standing upright',
  },
  {
    id: 'black',
    label: 'Black',
    ...coverSources('black'),
    width: 1073,
    height: 1465,
    alt: 'The black Lea Faka-Tonga book, shown standing upright',
  },
  {
    id: 'blue',
    label: 'Blue',
    ...coverSources('blue'),
    width: 1073,
    height: 1465,
    alt: 'The blue Lea Faka-Tonga book, shown standing upright',
  },
  {
    id: 'white',
    label: 'White',
    ...coverSources('white'),
    width: 1073,
    height: 1465,
    alt: 'The white Lea Faka-Tonga book, shown standing upright',
  },
])

const HOME_COLOUR_IDS = new Set(HOME_COLOURS.map(colour => colour.id))

export function isHomeColour(value) {
  return HOME_COLOUR_IDS.has(value)
}

export function readHomeColour(storage) {
  try {
    const browserStorage = storage ?? (typeof window === 'undefined' ? null : window.localStorage)
    const saved = browserStorage?.getItem(HOME_COLOUR_STORAGE_KEY)
    return isHomeColour(saved) ? saved : DEFAULT_HOME_COLOUR
  } catch {
    return DEFAULT_HOME_COLOUR
  }
}

export function saveHomeColour(colour, storage) {
  if (!isHomeColour(colour)) return false

  try {
    const browserStorage = storage ?? (typeof window === 'undefined' ? null : window.localStorage)
    if (!browserStorage) return false
    browserStorage.setItem(HOME_COLOUR_STORAGE_KEY, colour)
    return true
  } catch {
    return false
  }
}

export function getHomeColour(colour) {
  return HOME_COLOURS.find(option => option.id === colour) ?? HOME_COLOURS[0]
}
