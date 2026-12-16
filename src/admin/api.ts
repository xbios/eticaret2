export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message)
  }
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    ...init,
    credentials: 'same-origin',
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
  })

  if (response.status === 204) return undefined as T
  const result: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const message =
      typeof result === 'object' && result !== null && 'error' in result &&
      typeof result.error === 'string'
        ? result.error
        : 'İstek tamamlanamadı'
    throw new ApiError(message, response.status)
  }
  return result as T
}

export type AdminUser = {
  id: number
  fullName: string
  email: string
  phone: string | null
  role: 'admin' | 'product_manager' | 'customer'
  isActive: boolean
  createdAt: string
}

export type AdminProduct = {
  id: number
  sku: string
  name: string
  category: string
  price: number
  stock: number
  imageUrl: string | null
  description: string
  status: 'active' | 'draft'
  createdAt: string
  updatedAt: string
}
