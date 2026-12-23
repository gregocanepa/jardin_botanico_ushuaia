import { useEffect } from 'react'
import styles from './StationPreview.module.css'

export default function StationPreview({ station, strings, onGo, onClose }) {
  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  return (
    <aside className={styles.card} aria-label={station.name}>
      <div className={styles.header}>
        <div className={styles.num}>{station.order}</div>
        <div className={styles.titles}>
          <p className={styles.name}>{station.name}</p>
          {station.scientificName && <p className={styles.sci}>{station.scientificName}</p>}
        </div>
        <button type="button" className={styles.close} onClick={onClose} aria-label={strings.close}>×</button>
      </div>
      {station.shortDescription
        ? <p className={styles.desc}>{station.shortDescription}</p>
        : station.description && <p className={`${styles.desc} ${styles.clamped}`}>{station.description}</p>}
      <button type="button" className={styles.go} onClick={onGo}>{strings.goToStation}</button>
    </aside>
  )
}
