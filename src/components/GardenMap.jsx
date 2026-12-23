import { usePanZoom } from '../hooks/usePanZoom'
import { MAX_SCALE, MIN_SCALE } from '../map/panZoom.js'
import mapConfig from '../data/map.json'
import styles from './GardenMap.module.css'

const isPlaced = (station) => Number.isFinite(station.map?.x) && Number.isFinite(station.map?.y)

const toMapUnits = ({ x, y }) => `${(x / 100) * mapConfig.width},${(y / 100) * mapConfig.height}`

function RouteLine({ stations }) {
  if (stations.length < 2) return null
  return (
    <svg
      className={styles.route}
      viewBox={`0 0 ${mapConfig.width} ${mapConfig.height}`}
      aria-hidden="true"
      data-testid="map-route"
    >
      <polyline points={stations.map((station) => toMapUnits(station.map)).join(' ')} />
    </svg>
  )
}

function nearestPinSlug(container, x, y) {
  let nearest = null
  let nearestDistance = Infinity
  for (const pin of container.querySelectorAll('[data-slug]')) {
    const rect = pin.getBoundingClientRect()
    const distance = Math.hypot(rect.left + rect.width / 2 - x, rect.top + rect.height / 2 - y)
    if (distance < nearestDistance) {
      nearest = pin.dataset.slug
      nearestDistance = distance
    }
  }
  return nearest
}

function Pin({ station, selected, scale, label, onSelect }) {
  const select = (event) => {
    const fromKeyboard = event.detail === 0
    onSelect(fromKeyboard ? station.slug : nearestPinSlug(event.currentTarget.parentElement, event.clientX, event.clientY))
  }

  return (
    <button
      type="button"
      className={`${styles.pin} ${selected ? styles.pinSelected : ''}`}
      style={{ left: `${station.map.x}%`, top: `${station.map.y}%`, '--pin-scale': 1 / scale }}
      aria-label={label}
      aria-pressed={selected}
      data-slug={station.slug}
      onClick={select}
    >
      <span className={styles.pinDot}>{station.order}</span>
    </button>
  )
}

export default function GardenMap({ stations, selectedSlug, onSelect, strings }) {
  const placed = stations.filter(isPlaced)
  const { ref, view, zoomIn, zoomOut, reset, handlers } = usePanZoom()
  const zoomed = view.scale > MIN_SCALE

  const clearSelectionOnBackground = (event) => {
    if (event.target === event.currentTarget) onSelect(null)
  }

  return (
    <div className={styles.wrapper}>
      <div
        ref={ref}
        role="group"
        aria-label={strings.mapLabel}
        className={`${styles.viewport} ${zoomed ? styles.zoomed : ''}`}
        style={{ aspectRatio: `${mapConfig.width} / ${mapConfig.height}` }}
        {...handlers}
      >
        <div
          className={styles.content}
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
          onClick={clearSelectionOnBackground}
          data-testid="map-content"
        >
          <img className={styles.image} src={mapConfig.image} alt={strings.mapAlt} draggable={false} />
          {mapConfig.drawRoute && <RouteLine stations={placed} />}
          {placed.map((station) => (
            <Pin
              key={station.slug}
              station={station}
              selected={station.slug === selectedSlug}
              scale={view.scale}
              label={strings.pinLabel(station.order, station.name)}
              onSelect={onSelect}
            />
          ))}
        </div>
      </div>

      <div className={styles.controls}>
        <button type="button" className={styles.control} onClick={zoomIn} disabled={view.scale >= MAX_SCALE} aria-label={strings.zoomIn}>+</button>
        <button type="button" className={styles.control} onClick={zoomOut} disabled={!zoomed} aria-label={strings.zoomOut}>−</button>
        <button type="button" className={styles.control} onClick={reset} disabled={!zoomed} aria-label={strings.zoomReset}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  )
}
