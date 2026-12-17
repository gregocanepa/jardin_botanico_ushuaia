import { useEffect, useRef, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import {
  getPrecacheStatus,
  onPrecacheProgress,
  watchInstallFailure,
  retryDownload,
} from '../offline/precacheStatus'
import styles from './OfflineBanner.module.css'

export default function OfflineBanner() {
  const supported = typeof navigator !== 'undefined' && 'serviceWorker' in navigator
  const [status, setStatus] = useState(supported ? 'checking' : 'hidden')
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [fading, setFading] = useState(false)
  const [retryOffline, setRetryOffline] = useState(false)
  const statusRef = useRef(status)
  statusRef.current = status

  useEffect(() => {
    if (!supported) return
    return onPrecacheProgress((p) => setProgress((prev) => (p.done > prev.done ? p : prev)))
  }, [supported])

  const {
    offlineReady: [offlineReady],
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return
      if ((registration.installing || registration.waiting) && statusRef.current === 'checking') {
        setStatus('downloading')
      }
      watchInstallFailure(registration, () => {
        if (statusRef.current === 'downloading' || statusRef.current === 'checking') setStatus('error')
      })
    },
    onRegisterError() {
      setStatus('hidden')
    },
  })

  useEffect(() => {
    if (!supported) return
    let cancelled = false
    ;(async () => {
      const registration = await navigator.serviceWorker.getRegistration()
      if (!registration?.active) return
      const result = await getPrecacheStatus()
      if (cancelled) return
      if (!result || result.complete) setStatus('hidden')
      else if (registration.installing || registration.waiting) setStatus('downloading')
      else setStatus('error')
    })()
    return () => { cancelled = true }
  }, [supported])

  useEffect(() => {
    if (!offlineReady) return
    let cancelled = false
    ;(async () => {
      const result = await getPrecacheStatus()
      if (cancelled) return
      if (result?.complete) {
        setProgress({ done: result.total, total: result.total })
        setStatus('done')
      } else {
        setStatus('error')
      }
    })()
    return () => { cancelled = true }
  }, [offlineReady])

  useEffect(() => {
    if (status !== 'done') return
    const fade = setTimeout(() => setFading(true), 700)
    const hide = setTimeout(() => setStatus('hidden'), 1300)
    return () => { clearTimeout(fade); clearTimeout(hide) }
  }, [status])

  if (status === 'checking' || status === 'hidden') return null

  const percent = status === 'done' ? 100 : unverifiedPercent(progress)

  async function retry() {
    const started = await retryDownload()
    setRetryOffline(!started)
  }

  return (
    <div className={`${styles.overlay} ${fading ? styles.fading : ''}`}>
      <div className={styles.content}>
        <h1 className={styles.title}>Jardín Botánico</h1>

        {status === 'error' ? (
          <>
            <p className={styles.textEs} role="alert">No se pudo descargar todo el contenido para usar sin internet.</p>
            <p className={styles.textEn}>Couldn't download all the content for offline use.</p>
            {retryOffline && (
              <>
                <p className={styles.textEs} role="status">Sin conexión. Conectate al Wi-Fi de la entrada y volvé a intentar.</p>
                <p className={styles.textEn}>No connection. Connect to the entrance Wi-Fi and try again.</p>
              </>
            )}
            <button className={styles.primaryBtn} onClick={retry}>Reintentar · Retry</button>
          </>
        ) : (
          <>
            <p className={styles.textEs}>Descargando contenido para uso sin internet</p>
            <p className={styles.textEn}>Downloading content for offline use</p>
            <div
              className={styles.track}
              role="progressbar"
              aria-label="Descarga · Download"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
            >
              <div className={styles.fill} style={{ width: `${percent}%` }} />
            </div>
            <p className={styles.percent}>{percent}%</p>
          </>
        )}

        {status !== 'done' && (
          <button className={styles.linkBtn} onClick={() => setStatus('hidden')}>
            {status === 'error' ? 'Continuar igual · Continue anyway' : 'Continuar sin esperar · Continue without waiting'}
          </button>
        )}
      </div>
    </div>
  )
}

function unverifiedPercent({ done, total }) {
  if (!total) return 0
  return Math.min(99, Math.round((done / total) * 100))
}
