// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { validateStations } from './validateStations.js'

const makeStation = (overrides = {}) => ({
  id: 1,
  slug: 'orquideas',
  order: 1,
  name: { es: 'Orquídeas', en: 'Orchids' },
  scientificName: 'Familia Orchidaceae',
  shortDescription: { es: 'Corta', en: 'Short' },
  description: { es: 'Larga', en: 'Long' },
  facts: { es: { familia: 'Orchidaceae' }, en: { familia: 'Orchidaceae' } },
  tags: { es: ['Epífitas'], en: ['Epiphytes'] },
  audio: { es: '/audio/orquideas-es.mp4', en: '/audio/orquideas-en.mp4' },
  audioDuration: '2:34',
  map: { x: 30, y: 62.5 },
  images: ['/images/orquideas-1.jpg'],
  links: [{ label: 'Wikipedia', url: 'https://es.wikipedia.org/wiki/Orchidaceae' }],
  ...overrides
})

const second = (overrides = {}) =>
  makeStation({
    id: 2,
    slug: 'cactaceas',
    order: 2,
    audio: { es: '/audio/cactaceas-es.mp4', en: '/audio/cactaceas-en.mp4' },
    images: [],
    ...overrides
  })

const without = (station, field) => {
  const copy = { ...station }
  delete copy[field]
  return copy
}

const errorsFor = (stations, options) => validateStations(stations, options)

describe('validateStations', () => {
  it('accepts valid stations', () => {
    expect(errorsFor([makeStation(), second()])).toEqual([])
  })

  it('accepts a station without the optional fields', () => {
    const station = ['audioDuration', 'images', 'links'].reduce(without, makeStation())
    expect(errorsFor([station])).toEqual([])
  })

  it('rejects an empty list and a non-array', () => {
    expect(errorsFor([])).toEqual(['stations: must NOT have fewer than 1 items'])
    expect(errorsFor({})).toEqual(['stations: must be array'])
  })

  it('accepts a station with only id, slug, order, name, description and audio', () => {
    const station = ['scientificName', 'shortDescription', 'facts', 'tags', 'audioDuration', 'images', 'links'].reduce(
      without,
      makeStation()
    )
    expect(errorsFor([station])).toEqual([])
  })

  it.each(['id', 'slug', 'order', 'name', 'description', 'audio', 'map'])(
    'rejects a station without "%s"',
    (field) => {
      expect(errorsFor([without(makeStation(), field)])).toContain(
        `station #0${field === 'slug' ? '' : ' "orquideas"'}: must have required property '${field}'`
      )
    }
  )

  it('accepts a station in Spanish only', () => {
    const station = makeStation()
    const spanishOnly = ['name', 'shortDescription', 'description', 'facts', 'tags', 'audio'].reduce(
      (acc, field) => ({ ...acc, [field]: { es: station[field].es } }),
      station
    )
    expect(errorsFor([spanishOnly])).toEqual([])
  })

  it.each(['name', 'shortDescription', 'description', 'facts', 'tags', 'audio'])(
    'rejects "%s" missing the Spanish text',
    (field) => {
      const station = makeStation()
      const errors = errorsFor([{ ...station, [field]: { en: station[field].en } }])
      expect(errors).toContain(`station #0 "orquideas" ${field}: must have required property 'es'`)
    }
  )

  it.each([
    ['an empty string', ''],
    ['only whitespace', '   ']
  ])('rejects a translation that is %s', (_label, value) => {
    const errors = errorsFor([makeStation({ name: { es: 'Orquídeas', en: value } })])
    expect(errors).toEqual(['station #0 "orquideas" name.en: must match pattern "\\S"'])
  })

  it('rejects empty facts and tags', () => {
    const errors = errorsFor([makeStation({ facts: { es: {}, en: {} }, tags: { es: [], en: ['x'] } })])
    expect(errors).toEqual([
      'station #0 "orquideas" facts.es: must NOT have fewer than 1 properties',
      'station #0 "orquideas" facts.en: must NOT have fewer than 1 properties',
      'station #0 "orquideas" tags.es: must NOT have fewer than 1 items'
    ])
  })

  it('rejects unknown fields so typos do not go unnoticed', () => {
    const errors = errorsFor([makeStation({ shortDesciption: { es: 'x', en: 'x' } })])
    expect(errors).toEqual(['station #0 "orquideas": unknown field "shortDesciption"'])
  })

  it.each(['Orquideas', 'orquídeas', 'orquideas ', 'orq_ideas', '-orquideas', 'orquideas--rojas', ''])(
    'rejects the non URL-safe slug %j',
    (slug) => {
      const errors = errorsFor([makeStation({ slug })])
      expect(errors).toContain(`station #0 "${slug}" slug: must match pattern "^[a-z0-9]+(-[a-z0-9]+)*$"`)
    }
  )

  it.each([
    ['id', 2],
    ['slug', 'cactaceas'],
    ['order', 2]
  ])('rejects a duplicated %s', (field, value) => {
    const errors = errorsFor([makeStation({ [field]: value }), second()])
    const firstLabel = field === 'slug' ? 'station #0 "cactaceas"' : 'station #0 "orquideas"'
    expect(errors).toEqual([`station #1 "cactaceas": duplicate ${field} ${JSON.stringify(value)} (also in ${firstLabel})`])
  })

  it('rejects non-integer ids and orders', () => {
    const errors = errorsFor([makeStation({ id: '1', order: 1.5 })])
    expect(errors).toEqual([
      'station #0 "orquideas" id: must be integer',
      'station #0 "orquideas" order: must be integer'
    ])
  })

  it('rejects facts whose keys differ between languages', () => {
    const facts = { es: { familia: 'Orchidaceae', habitat: 'Tropical' }, en: { familia: 'Orchidaceae' } }
    expect(errorsFor([makeStation({ facts })])).toEqual([
      'station #0 "orquideas" facts: keys differ between languages (es: familia, habitat / en: familia)'
    ])
  })

  it('rejects audio, image and link paths with the wrong shape', () => {
    const errors = errorsFor([
      makeStation({
        audio: { es: '/assets/audio/orquideas-es.mp3', en: '/audio/orquideas-en.mp4' },
        images: ['images/orquideas-1.jpg'],
        links: [{ label: 'Wikipedia', url: 'http://es.wikipedia.org' }],
        audioDuration: '2:75'
      })
    ])
    expect(errors).toEqual([
      'station #0 "orquideas" audio.es: must match pattern "^/audio/[^/]+\\.mp4$"',
      'station #0 "orquideas" audioDuration: must match pattern "^\\d+:[0-5]\\d$"',
      'station #0 "orquideas" images.0: must match pattern "^/images/[^/]+\\.(jpe?g|png|webp)$"',
      'station #0 "orquideas" links.0.url: must match pattern "^https://"'
    ])
  })

  it('rejects map positions outside the map or incomplete', () => {
    const errors = errorsFor([makeStation({ map: { x: -1, y: 100.5 } }), second({ map: { x: 50 } })])
    expect(errors).toEqual([
      'station #0 "orquideas" map.x: must be >= 0',
      'station #0 "orquideas" map.y: must be <= 100',
      "station #1 \"cactaceas\" map: must have required property 'y'"
    ])
  })

  it('reports audio and image files that are missing from public/', () => {
    const existing = new Set(['/audio/orquideas-es.mp4'])
    const errors = errorsFor([makeStation()], { assetExists: (path) => existing.has(path) })
    expect(errors).toEqual([
      'station #0 "orquideas": missing file public/audio/orquideas-en.mp4',
      'station #0 "orquideas": missing file public/images/orquideas-1.jpg'
    ])
  })

  it('skips the cross-station checks when an entry is not an object', () => {
    expect(errorsFor([makeStation(), null])).toEqual(['station #1: must be object'])
  })
})
