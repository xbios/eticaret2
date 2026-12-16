import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { NavLink } from 'react-router'

const menuItems = [
  { to: '/', label: 'Ana Sayfa', end: true },
  { to: '/products', label: 'Ürünler', end: false },
  { to: '/blog', label: 'Blog', end: false },
]

/** Tüm vitrin ekranlarında ortak ana menü. Masaüstünde satır içi, mobilde açılır panel. */
export default function MainNav() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [open])

  return (
    <div className="main-nav">
      <button
        className="icon-button main-nav-toggle"
        type="button"
        aria-label="Menüyü aç"
        aria-expanded={open}
        aria-controls="main-nav-links"
        onClick={() => setOpen(true)}
      >
        <Menu size={22} />
      </button>
      <nav id="main-nav-links" className={open ? 'main-nav-links main-nav-open' : 'main-nav-links'} aria-label="Ana menü">
        <button className="icon-button main-nav-close" type="button" aria-label="Menüyü kapat" onClick={() => setOpen(false)}>
          <X size={22} />
        </button>
        {menuItems.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setOpen(false)}>
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
