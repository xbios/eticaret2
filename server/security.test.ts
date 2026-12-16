import { describe, expect, it } from 'vitest'
import { hasPermission } from './authorization.ts'
import {
  createSessionToken,
  hashPassword,
  verifyPassword,
  verifySessionToken,
} from './security.ts'

describe('admin authentication primitives', () => {
  it('hashes passwords with a per-password salt and verifies only the matching password', () => {
    const first = hashPassword('a-secure-demo-password')
    const second = hashPassword('a-secure-demo-password')

    expect(first.salt).not.toBe(second.salt)
    expect(first.hash).not.toBe(second.hash)
    expect(verifyPassword('a-secure-demo-password', first.salt, first.hash)).toBe(true)
    expect(verifyPassword('wrong-password', first.salt, first.hash)).toBe(false)
  })

  describe('role permissions', () => {
    it('limits product managers to catalog work and blocks customer admin access', () => {
      expect(hasPermission('admin', 'users:manage')).toBe(true)
      expect(hasPermission('admin', 'products:manage')).toBe(true)
      expect(hasPermission('product_manager', 'products:manage')).toBe(true)
      expect(hasPermission('product_manager', 'users:manage')).toBe(false)
      expect(hasPermission('customer', 'products:manage')).toBe(false)
      expect(hasPermission('customer', 'users:manage')).toBe(false)
    })
  })

  it('accepts a valid session token and rejects altered or expired tokens', () => {
    const now = Date.UTC(2026, 11, 10)
    const token = createSessionToken(42, 'a-secret-key-long-enough-for-tests-123', now)

    expect(verifySessionToken(token, 'a-secret-key-long-enough-for-tests-123', now)).toMatchObject({
      userId: 42,
    })
    expect(verifySessionToken(`${token.slice(0, -1)}x`, 'a-secret-key-long-enough-for-tests-123', now)).toBeNull()
    expect(verifySessionToken(token, 'another-secret-key-long-enough-for-tests-123', now)).toBeNull()
    expect(
      verifySessionToken(token, 'a-secret-key-long-enough-for-tests-123', now + 9 * 60 * 60 * 1000),
    ).toBeNull()
  })
})
