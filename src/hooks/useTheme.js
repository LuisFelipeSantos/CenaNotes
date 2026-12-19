import { useEffect, useState } from 'react'

const storeKey = 'cenanotes.theme'

function stored() {
  try {
    return localStorage.getItem(storeKey) === 'dark'
  } catch {
    return false
  }
}

// Padrão: tema claro. O escuro só vale se a pessoa escolher, e fica lembrado neste navegador.
export function useTheme() {
  const [dark, setDark] = useState(stored)

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#16211c' : '#ffffff')
  }, [dark])

  function toggle() {
    const next = !dark
    try {
      if (next) localStorage.setItem(storeKey, 'dark')
      else localStorage.removeItem(storeKey)
    } catch { /* sem armazenamento: vale só nesta visita */ }
    setDark(next)
  }

  return [dark, toggle]
}
