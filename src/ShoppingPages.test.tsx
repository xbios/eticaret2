// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import CartPage from './CartPage'
import CheckoutPage from './CheckoutPage'
import FavoritesPage from './FavoritesPage'

function response(status: number, body?: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('shopping pages', () => {
  it('requires a customer session to view the cart', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(response(401, { error: 'Oturum açmanız gerekiyor' })),
    )

    render(
      <MemoryRouter>
        <CartPage />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Sepetinizi görüntülemek ve kullanmak için hesabınıza giriş yapın.')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Giriş yap / Hesap oluştur' })).toBeTruthy()
  })

  it('persists cart quantity changes and reloads the updated cart', async () => {
    const item = {
      productId: 1,
      name: 'Cloud koltuk',
      category: 'Oturma Odası',
      price: 13850,
      stock: 5,
      imageUrl: null,
      quantity: 2,
    }
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response(200, { items: [item] }))
      .mockResolvedValueOnce(response(200, { cartCount: 3 }))
      .mockResolvedValueOnce(response(200, { items: [{ ...item, quantity: 3 }] }))
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter>
        <CartPage />
      </MemoryRouter>,
    )

    fireEvent.click(await screen.findByRole('button', { name: 'Cloud koltuk adetini artır' }))

    await waitFor(() => expect(screen.getByText('3')).toBeTruthy())
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/cart/items/1',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ quantity: 3 }),
      }),
    )
  })

  it('lets a signed-in customer save an address while keeping order creation disabled', async () => {
    const item = {
      productId: 1,
      name: 'Cloud koltuk',
      category: 'Oturma Odası',
      price: 13850,
      stock: 5,
      imageUrl: null,
      quantity: 1,
    }
    const address = {
      id: 8,
      label: 'Ev',
      recipientName: 'Ada Yılmaz',
      phone: '+90 555 123 4567',
      city: 'İstanbul',
      district: 'Kadıköy',
      postalCode: null,
      addressLine: 'Moda Caddesi No 1',
      createdAt: '2026-04-04T10:00:00.000Z',
    }
    const fetchMock = vi.fn((path: string, init?: RequestInit) => {
      if (path === '/api/cart') return Promise.resolve(response(200, { items: [item] }))
      if (path === '/api/addresses' && init?.method !== 'POST') {
        return Promise.resolve(response(200, { addresses: [] }))
      }
      if (path === '/api/addresses' && init?.method === 'POST') {
        return Promise.resolve(response(201, { address }))
      }
      return Promise.reject(new Error(`Unexpected request: ${path}`))
    })
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter>
        <CheckoutPage />
      </MemoryRouter>,
    )

    fireEvent.change(await screen.findByLabelText('Adres başlığı'), { target: { value: 'Ev' } })
    fireEvent.change(screen.getByLabelText('Alıcı adı soyadı'), { target: { value: 'Ada Yılmaz' } })
    fireEvent.change(screen.getByLabelText('Telefon'), { target: { value: '+90 555 123 4567' } })
    fireEvent.change(screen.getByLabelText('İl'), { target: { value: 'İstanbul' } })
    fireEvent.change(screen.getByLabelText('İlçe'), { target: { value: 'Kadıköy' } })
    fireEvent.change(screen.getByLabelText('Açık adres'), { target: { value: 'Moda Caddesi No 1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Adresi kaydet' }))

    expect(await screen.findByText('Moda Caddesi No 1')).toBeTruthy()
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/addresses',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          label: 'Ev',
          recipientName: 'Ada Yılmaz',
          phone: '+90 555 123 4567',
          city: 'İstanbul',
          district: 'Kadıköy',
          postalCode: '',
          addressLine: 'Moda Caddesi No 1',
        }),
      }),
    )
    expect(screen.getByRole('radio').matches(':checked')).toBe(true)
    expect(screen.getByRole('button', { name: 'Ödeme sağlayıcısı seçilmedi' }).hasAttribute('disabled')).toBe(true)
    expect(fetchMock).not.toHaveBeenCalledWith('/api/orders', expect.anything())
  })

  it('removes a favorite from the persisted favorites list', async () => {
    const product = {
      productId: 2,
      name: 'Askın akustik lamba',
      category: 'Aydınlatma',
      price: 4750,
      stock: 14,
      imageUrl: null,
    }
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response(200, { products: [product] }))
      .mockResolvedValueOnce(response(204))
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter>
        <FavoritesPage />
      </MemoryRouter>,
    )

    fireEvent.click(await screen.findByRole('button', {
      name: 'Askın akustik lamba favorilerden çıkar',
    }))

    await waitFor(() => expect(screen.queryByText('Askın akustik lamba')).toBeNull())
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/favorites/2',
      expect.objectContaining({ method: 'DELETE' }),
    )
  })
})
