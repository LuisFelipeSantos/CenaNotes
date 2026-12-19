import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'

// Lua no tema claro (escurecer), sol no tema escuro (clarear). O padrão é o claro.
export default function ThemeToggle() {
  const [dark, toggle] = useTheme()
  const label = dark ? 'Usar tema claro' : 'Usar tema escuro'
  const Icon = dark ? Sun : Moon
  return <button type="button" className="theme" onClick={toggle} aria-label={label} title={label}>
    <Icon size={18} aria-hidden="true"/>
  </button>
}
