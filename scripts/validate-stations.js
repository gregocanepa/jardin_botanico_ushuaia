import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { validateStations } from '../src/data/validateStations.js'

const STATIONS_FILE = fileURLToPath(new URL('../src/data/stations.json', import.meta.url))
const PUBLIC_DIR = fileURLToPath(new URL('../public', import.meta.url))

function readStations() {
  try {
    return JSON.parse(readFileSync(STATIONS_FILE, 'utf8'))
  } catch (error) {
    console.error(`✗ src/data/stations.json is not valid JSON: ${error.message}`)
    process.exit(1)
  }
}

const stations = readStations()
const errors = validateStations(stations, { assetExists: (path) => existsSync(PUBLIC_DIR + path) })

if (errors.length > 0) {
  console.error(`✗ src/data/stations.json has ${errors.length} error(s):`)
  for (const error of errors) console.error(`  - ${error}`)
  process.exit(1)
}

console.log(`✓ src/data/stations.json: ${stations.length} stations OK`)
