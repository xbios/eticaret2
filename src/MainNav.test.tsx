// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import MainNav from './MainNav'

afterEach(cleanup)

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <MainNav />
    </MemoryRouter>,
  )
}

describe('MainNav', () => {
  it('Ana Sayfa, Ürünler ve Blog bağlantılarını gösterir', () => {
    renderAt('/')
    const menu = screen.getByRole('navigation', { name: 'Ana menü' })
    const links = Array.from(menu.querySelectorAll('a')).map((link) => [link.textContent, link.getAttribute('href')])
    expect(links).toEqual([['Ana Sayfa', '/'], ['Ürünler', '/products'], ['Blog', '/blog']])
  })

  it('bulunulan sayfayı işaretler; ürün detayında Ürünler etkin kalır', () => {
    renderAt('/products/12')
    expect(screen.getByRole('link', { name: 'Ürünler' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('link', { name: 'Ana Sayfa' }).getAttribute('aria-current')).toBeNull()
  })

  it('mobil menüyü açar ve Escape ile kapatır', () => {
    renderAt('/blog')
    const toggle = screen.getByRole('button', { name: 'Menüyü aç' })
    fireEvent.click(toggle)
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
  })
})
