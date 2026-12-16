import type { Product } from './catalog'

export type StorefrontUser = {
  id: number
  fullName: string
  email: string
  phone: string | null
  role: 'admin' | 'product_manager' | 'customer'
  isActive: boolean
  createdAt: string
}

export type CartItem = Omit<Product, 'id'> & {
  productId: number
  stock: number
  quantity: number
}

export type FavoriteProduct = Omit<Product, 'id'> & {
  productId: number
  stock: number
}

export type CustomerAddress = {
  id: number
  label: string
  recipientName: string
  phone: string
  city: string
  district: string
  postalCode: string | null
  addressLine: string
  createdAt: string
}

export class StorefrontApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

export async function storefrontRequest<T>(path: string, init: RequestInit = {}) {
  const response = await fetch(path, {
    ...init,
    credentials: 'same-origin',
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
  })

  const result: unknown = response.status === 204 ? undefined : await response.json().catch(() => null)
  if (!response.ok) {
    const message =
      typeof result === 'object' && result !== null && 'error' in result && typeof result.error === 'string'
        ? result.error
        : 'İstek tamamlanamadı.'
    throw new StorefrontApiError(message, response.status)
  }
  return result as T
}
