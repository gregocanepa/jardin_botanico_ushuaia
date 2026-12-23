import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAllStations } from '../hooks/useStation'
import { useLang } from '../context/LanguageContext'
import { strings } from '../i18n/strings'
import LanguageToggle from '../components/LanguageToggle'
import GardenMap from '../components/GardenMap'
import StationPreview from '../components/StationPreview'
import styles from './Home.module.css'

export default function Home() {
  const navigate = useNavigate()
  const { stations } = useAllStations()
  const { lang } = useLang()
  const s = strings[lang]
  const [selectedSlug, setSelectedSlug] = useState(null)
  const selected = stations.find(station => station.slug === selectedSlug) ?? null
  const closePreview = useCallback(() => setSelectedSlug(null), [])

  return (
    <div className={`${styles.page} ${selected ? styles.withPreview : ''}`}>

      <header className={styles.header}>
        <div className={styles.headerRow}>
          <h1 className={styles.title}>Jardín Botánico</h1>
          <LanguageToggle light />
        </div>
        <p className={styles.subtitle}>{s.subtitle} · {stations.length} {s.stations}</p>
      </header>

      <GardenMap
        stations={stations}
        selectedSlug={selectedSlug}
        onSelect={setSelectedSlug}
        strings={s}
      />

      <section className={styles.list} aria-labelledby="stations-list-label">
        <p id="stations-list-label" className={styles.listLabel}>{s.stationsList}</p>
        {stations.map(station => (
          <button
            key={station.id}
            className={styles.stationItem}
            onClick={() => navigate(`/estacion/${station.slug}`)}
          >
            <div className={styles.stationNum}>{station.order}</div>
            <div className={styles.stationInfo}>
              <p className={styles.stationName}>{station.name}</p>
              {station.scientificName && <p className={styles.stationSci}>{station.scientificName}</p>}
              {station.shortDescription && <p className={styles.stationDesc}>{station.shortDescription}</p>}
            </div>
            <span className={styles.arrow}>›</span>
          </button>
        ))}
      </section>

      {selected && (
        <StationPreview
          station={selected}
          strings={s}
          onGo={() => navigate(`/estacion/${selected.slug}`)}
          onClose={closePreview}
        />
      )}

    </div>
  )
}
