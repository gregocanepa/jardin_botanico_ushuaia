import { useLayoutEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { LanguageProvider } from './context/LanguageContext'
import Home from './pages/Home.jsx'
import Station from './pages/Station.jsx'
import NotFound from './pages/NotFound.jsx'
import OfflineBanner from './components/OfflineBanner.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'

export default function App() {
  const { pathname } = useLocation()
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <ErrorBoundary fallback={null}>
          <OfflineBanner />
        </ErrorBoundary>
        <ErrorBoundary resetKey={pathname}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/estacion/:slug" element={<Station />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </ErrorBoundary>
      </LanguageProvider>
    </ErrorBoundary>
  )
}
