import { createContext, useContext, useState } from 'react'

const LanguageContext = createContext()
const STORAGE_KEY = 'lang'

function readStoredLang() {
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function storeLang(lang) {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang)
  } catch {
    return
  }
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => readStoredLang() || 'es')

  const toggle = () => {
    const next = lang === 'es' ? 'en' : 'es'
    storeLang(next)
    setLang(next)
  }

  return (
    <LanguageContext.Provider value={{ lang, toggle }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLang() {
  return useContext(LanguageContext)
}
