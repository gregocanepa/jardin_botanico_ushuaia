import Ajv from 'ajv'
import schema from './stations.schema.json' with { type: 'json' }

export const LANGS = ['es', 'en']
const UNIQUE_FIELDS = ['id', 'slug', 'order']

const validateSchema = new Ajv({ allErrors: true }).compile(schema)

function stationLabel(stations, index) {
  const slug = stations[index]?.slug
  return typeof slug === 'string' ? `station #${index} "${slug}"` : `station #${index}`
}

function describeSchemaError(stations, error) {
  const [, index, ...path] = error.instancePath.split('/')
  if (index === undefined) return `stations: ${error.message}`
  const field = path.join('.')
  const detail =
    error.keyword === 'additionalProperties'
      ? `unknown field "${error.params.additionalProperty}"`
      : error.message
  return `${stationLabel(stations, Number(index))}${field ? ` ${field}` : ''}: ${detail}`
}

function schemaErrors(stations) {
  if (validateSchema(stations)) return []
  return validateSchema.errors.map((error) => describeSchemaError(stations, error))
}

function duplicateErrors(stations, field) {
  const seen = new Map()
  const errors = []
  stations.forEach((station, index) => {
    const value = station[field]
    if (value === undefined) return
    if (seen.has(value)) {
      errors.push(`${stationLabel(stations, index)}: duplicate ${field} ${JSON.stringify(value)} (also in ${stationLabel(stations, seen.get(value))})`)
    } else {
      seen.set(value, index)
    }
  })
  return errors
}

function factKeyErrors(stations) {
  return stations.flatMap((station, index) => {
    const facts = station.facts
    const langs = LANGS.filter((lang) => facts?.[lang] && typeof facts[lang] === 'object')
    if (langs.length < 2) return []
    const [reference, ...others] = langs.map((lang) => Object.keys(facts[lang]).sort().join(', '))
    return others.some((keys) => keys !== reference)
      ? [`${stationLabel(stations, index)} facts: keys differ between languages (${langs.map((lang) => `${lang}: ${Object.keys(facts[lang]).join(', ')}`).join(' / ')})`]
      : []
  })
}

function assetPaths(station) {
  const audio = LANGS.map((lang) => station.audio?.[lang]).filter((path) => typeof path === 'string')
  const images = Array.isArray(station.images) ? station.images.filter((path) => typeof path === 'string') : []
  return [...audio, ...images]
}

function missingAssetErrors(stations, assetExists) {
  return stations.flatMap((station, index) =>
    assetPaths(station)
      .filter((path) => path.startsWith('/') && !assetExists(path))
      .map((path) => `${stationLabel(stations, index)}: missing file public${path}`)
  )
}

export function validateStations(stations, { assetExists } = {}) {
  const errors = schemaErrors(stations)
  const isObject = (station) => station !== null && typeof station === 'object'
  if (!Array.isArray(stations) || !stations.every(isObject)) return errors
  return [
    ...errors,
    ...UNIQUE_FIELDS.flatMap((field) => duplicateErrors(stations, field)),
    ...factKeyErrors(stations),
    ...(assetExists ? missingAssetErrors(stations, assetExists) : [])
  ]
}
