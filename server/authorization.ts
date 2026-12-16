export type UserRole = 'admin' | 'product_manager' | 'customer'
export type Permission = 'users:manage' | 'products:manage'

export function hasPermission(role: UserRole, permission: Permission) {
  if (role === 'admin') return true
  return role === 'product_manager' && permission === 'products:manage'
}
