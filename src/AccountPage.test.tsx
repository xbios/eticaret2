// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AccountPage from './AccountPage'

function response(status: number, body: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response
}

function renderAccountPage() {
  return render(
    <MemoryRouter>
      <AccountPage />
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('AccountPage', () => {
  it('registers a customer with the required contact details', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response(401, { error: 'Oturum açmanız gerekiyor' }))
      .mockResolvedValueOnce(response(201, {
        user: {
          id: 8,
          fullName: 'Erol Kaya',
          email: 'erol@example.com',
          phone: '+905551234567',
          role: 'customer',
          isActive: true,
          createdAt: '2026-12-10T00:00:00.000Z',
        },
      }))
    vi.stubGlobal('fetch', fetchMock)

    renderAccountPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Hesabınız yok mu? Kayıt olun' }))
    fireEvent.change(screen.getByLabelText('Ad soyad'), { target: { value: 'Erol Kaya' } })
    fireEvent.change(screen.getByLabelText('Telefon'), { target: { value: '+905551234567' } })
    fireEvent.change(screen.getByLabelText('E-posta'), { target: { value: 'erol@example.com' } })
    fireEvent.change(screen.getByLabelText('Parola'), { target: { value: 'a-secure-password-123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Hesap oluştur' }))

    expect(await screen.findByRole('heading', { name: 'Profil bilgilerim' })).toBeTruthy()
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/auth/register',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          fullName: 'Erol Kaya',
          email: 'erol@example.com',
          phone: '+905551234567',
          password: 'a-secure-password-123',
        }),
      }),
    )
  })

  it('updates the signed-in customer profile', async () => {
    const currentUser = {
      id: 8,
      fullName: 'Erol Kaya',
      email: 'erol@example.com',
      phone: '+905551234567',
      role: 'customer',
      isActive: true,
      createdAt: '2026-12-10T00:00:00.000Z',
    }
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response(200, { user: currentUser }))
      .mockResolvedValueOnce(response(200, {
        user: { ...currentUser, fullName: 'Erol K', phone: '+905559876543' },
      }))
    vi.stubGlobal('fetch', fetchMock)

    renderAccountPage()
    fireEvent.change(await screen.findByLabelText('Ad soyad'), { target: { value: 'Erol K' } })
    fireEvent.change(screen.getByLabelText('Telefon'), { target: { value: '+905559876543' } })
    fireEvent.click(screen.getByRole('button', { name: 'Profili güncelle' }))

    expect(await screen.findByText('Profil bilgileriniz güncellendi.')).toBeTruthy()
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/auth/profile',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ fullName: 'Erol K', phone: '+905559876543' }),
      }),
    )
  })
})
