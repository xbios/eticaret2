// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ProductsPage from './ProductsPage'

function response(status: number, body?: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response
}

const products = [
  {
    id: 1,
    name: 'Lina Koltuk',
    category: 'Oturma Odası',
    price: 13850,
    imageUrl: null,
    description: 'Yumuşak dokulu kadife kumaş',
  },
  {
    id: 2,
    name: 'Masa Lambası',
    category: 'Aydınlatma',
    price: 3200,
    imageUrl: null,
    description: 'El yapımı seramik gövde',
  },
  {
    id: 3,
    name: 'Yemek Masası',
    category: 'Yemek Odası',
    price: 9500,
    imageUrl: null,
    description: 'Masif meşe ağacı',
  },
]

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('products page', () => {
  it('filters products by category and search query', async () => {
    vi.stubGlobal('fetch', vi.fn((path: string) => {
      if (path === '/api/products') return Promise.resolve(response(200, { products }))
      if (path === '/api/auth/me') return Promise.resolve(response(401, { error: 'Oturum açmanız gerekiyor' }))
      return Promise.reject(new Error(`Unexpected request: ${path}`))
    }))

    render(
      <MemoryRouter>
        <ProductsPage />
      </MemoryRouter>,
    )

    expect(await screen.findByText('3 ürün bulundu')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Kategori'), { target: { value: 'Aydınlatma' } })
    fireEvent.change(screen.getByRole('searchbox', { name: 'Ürün ara' }), { target: { value: 'seramik' } })

    expect(screen.getByText('1 ürün bulundu')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Masa Lambası' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Lina Koltuk' })).toBeNull()
  })

  it('sorts the product grid by price', async () => {
    vi.stubGlobal('fetch', vi.fn((path: string) => {
      if (path === '/api/products') return Promise.resolve(response(200, { products }))
      if (path === '/api/auth/me') return Promise.resolve(response(401, { error: 'Oturum açmanız gerekiyor' }))
      return Promise.reject(new Error(`Unexpected request: ${path}`))
    }))

    render(
      <MemoryRouter>
        <ProductsPage />
      </MemoryRouter>,
    )

    const sortControl = await screen.findByRole('combobox', { name: 'Sırala' })
    fireEvent.change(sortControl, { target: { value: 'price-asc' } })

    const cards = screen.getAllByRole('article')
    expect(cards.map((card) => within(card).getByRole('heading', { level: 2 }).textContent)).toEqual([
      'Masa Lambası',
      'Yemek Masası',
      'Lina Koltuk',
    ])
  })
})
