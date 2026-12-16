import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import sql from 'mssql'
import { hasPermission, type Permission, type UserRole } from './authorization.ts'
import {
  createSessionToken,
  hashPassword,
  sessionDurationSeconds,
  verifyPassword,
  verifySessionToken,
} from './security.ts'

type ProductStatus = 'active' | 'draft'
type PublicUser = {
  id: number
  fullName: string
  email: string
  phone: string | null
  role: UserRole
  isActive: boolean
  createdAt: Date
}

type UserRow = {
  id: number
  fullName: string
  email: string
  phone?: string | null
  role: UserRole
  isActive: boolean
  passwordSalt?: string
  passwordHash?: string
  createdAt: Date
}

type CartItemRow = {
  productId: number
  name: string
  category: string
  price: number
  stock: number
  imageUrl: string | null
  quantity: number
}

type FavoriteProductRow = Omit<CartItemRow, 'quantity'>

type CustomerAddress = {
  id: number
  label: string
  recipientName: string
  phone: string
  city: string
  district: string
  postalCode: string | null
  addressLine: string
  createdAt: Date
}

type AddressFields = Omit<CustomerAddress, 'id' | 'createdAt'>

type ProductFields = {
  sku?: string
  name?: string
  category?: string
  price?: number
  stock?: number
  imageUrl?: string | null
  description?: string
  status?: ProductStatus
}

class HttpError extends Error {
  readonly status: number

  constructor(
    status: number,
    message: string,
  ) {
    super(message)
    this.status = status
  }
}

const SESSION_COOKIE = 'karton_session'
const SESSION_SECRET = process.env.SESSION_SECRET
const COOKIE_SECURE = process.env.NODE_ENV === 'production'
const loginAttempts = new Map<string, { count: number; resetAt: number }>()
let pool: sql.ConnectionPool

function requiredEnv(name: string) {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(`Eksik ortam değişkeni: ${name}`)
  return value
}

function setSecurityHeaders(response: ServerResponse) {
  response.setHeader('X-Content-Type-Options', 'nosniff')
  response.setHeader('Referrer-Policy', 'same-origin')
  response.setHeader('Cache-Control', 'no-store')
}

function sendJson(response: ServerResponse, statusCode: number, data: unknown) {
  setSecurityHeaders(response)
  response.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' })
  response.end(JSON.stringify(data))
}

function sendEmpty(response: ServerResponse, statusCode: number) {
  setSecurityHeaders(response)
  response.writeHead(statusCode)
  response.end()
}

async function readJson(request: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = []
  let length = 0
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    length += buffer.length
    if (length > 1_000_000) throw new HttpError(413, 'İstek gövdesi çok büyük')
    chunks.push(buffer)
  }
  if (length === 0) return {}
  try {
    const parsed: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      throw new HttpError(400, 'İstek gövdesi JSON nesnesi olmalı')
    }
    return parsed as Record<string, unknown>
  } catch (error) {
    if (error instanceof HttpError) throw error
    throw new HttpError(400, 'Geçersiz JSON')
  }
}

function cookieValue(request: IncomingMessage, name: string) {
  const cookies = request.headers.cookie?.split(';') ?? []
  const prefix = `${name}=`
  const cookie = cookies.map((part) => part.trim()).find((part) => part.startsWith(prefix))
  return cookie ? decodeURIComponent(cookie.slice(prefix.length)) : undefined
}

function sessionCookie(value: string, maxAge: number) {
  const secure = COOKIE_SECURE ? '; Secure' : ''
  return `${SESSION_COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`
}

function validString(value: unknown, minLength: number, maxLength: number): value is string {
  return typeof value === 'string' && value.trim().length >= minLength && value.trim().length <= maxLength
}

function normalizeEmail(value: unknown) {
  if (typeof value !== 'string') throw new HttpError(400, 'Geçerli bir e-posta adresi girin')
  const email = value.trim().toLowerCase()
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, 'Geçerli bir e-posta adresi girin')
  }
  return email
}

function normalizePhone(value: unknown) {
  if (!validString(value, 7, 30)) throw new HttpError(400, 'Telefon numarası 7-30 karakter olmalı')
  const phone = value.trim()
  const digitCount = phone.replace(/\D/g, '').length
  if (!/^[+()\d\s.-]+$/.test(phone) || digitCount < 7 || digitCount > 15) {
    throw new HttpError(400, 'Geçerli bir telefon numarası girin')
  }
  return phone
}

function parseRole(value: unknown): UserRole {
  if (value === 'admin' || value === 'product_manager' || value === 'customer') return value
  throw new HttpError(400, 'Geçersiz kullanıcı rolü')
}

function parseActive(value: unknown) {
  if (typeof value !== 'boolean') throw new HttpError(400, 'Hesap durumu geçersiz')
  return value
}

function mapUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    fullName: row.fullName,
    email: row.email,
    phone: row.phone ?? null,
    role: row.role,
    isActive: row.isActive,
    createdAt: row.createdAt,
  }
}

function publicProductColumns() {
  return 'id, sku, name, category, price, stock, image_url AS imageUrl, description, status, created_at AS createdAt, updated_at AS updatedAt'
}

function storefrontProductColumns() {
  return 'id, name, category, price, image_url AS imageUrl, description'
}

function mssqlPool() {
  return pool
}

async function requireUser(request: IncomingMessage): Promise<PublicUser> {
  const token = cookieValue(request, SESSION_COOKIE)
  if (!token || !SESSION_SECRET) throw new HttpError(401, 'Oturum açmanız gerekiyor')
  const claims = verifySessionToken(token, SESSION_SECRET)
  if (!claims) throw new HttpError(401, 'Oturumunuz geçersiz veya süresi dolmuş')

  const result = await mssqlPool()
    .request()
    .input('id', sql.Int, claims.userId)
    .query<UserRow>(
      'SELECT id, full_name AS fullName, email, phone, role, is_active AS isActive, created_at AS createdAt FROM dbo.AppUsers WHERE id = @id AND is_active = 1',
    )
  const user = result.recordset[0]
  if (!user) throw new HttpError(401, 'Hesap aktif değil veya bulunamadı')
  return mapUser(user)
}

async function requireCustomer(request: IncomingMessage) {
  const user = await requireUser(request)
  if (user.role !== 'customer') throw new HttpError(403, 'Bu işlem yalnızca müşteri hesapları içindir')
  return user
}

function requirePermission(user: PublicUser, permission: Permission) {
  if (!hasPermission(user.role, permission)) throw new HttpError(403, 'Bu işlem için yetkiniz yok')
}

function enforceAuthenticationRateLimit(request: IncomingMessage) {
  const address = request.socket.remoteAddress ?? 'unknown'
  const now = Date.now()
  const current = loginAttempts.get(address)
  if (!current || current.resetAt <= now) {
    loginAttempts.set(address, { count: 1, resetAt: now + 15 * 60 * 1000 })
    return
  }
  if (current.count >= 10) throw new HttpError(429, 'Çok fazla kimlik doğrulama denemesi. Bir süre sonra tekrar deneyin.')
  current.count += 1
}

function clearAuthenticationRateLimit(request: IncomingMessage) {
  const address = request.socket.remoteAddress ?? 'unknown'
  loginAttempts.delete(address)
}

function productFields(body: Record<string, unknown>, partial: boolean): ProductFields {
  const fields: ProductFields = {}
  const required = (key: string) => {
    if (!partial && !(key in body)) throw new HttpError(400, `Eksik alan: ${key}`)
  }

  required('sku')
  if ('sku' in body) {
    if (!validString(body.sku, 2, 40)) throw new HttpError(400, 'Stok kodu 2-40 karakter olmalı')
    const sku = body.sku.trim().toUpperCase()
    fields.sku = sku
    if (!/^[A-Z0-9][A-Z0-9._-]*$/.test(sku)) {
      throw new HttpError(400, 'Stok kodu harf, rakam, nokta, tire veya alt çizgi içermeli')
    }
  }

  required('name')
  if ('name' in body) {
    if (!validString(body.name, 2, 150)) throw new HttpError(400, 'Ürün adı 2-150 karakter olmalı')
    fields.name = body.name.trim()
  }

  required('category')
  if ('category' in body) {
    if (!validString(body.category, 2, 60)) throw new HttpError(400, 'Kategori 2-60 karakter olmalı')
    fields.category = body.category.trim()
  }

  required('price')
  if ('price' in body) {
    if (typeof body.price !== 'number' || !Number.isFinite(body.price) || body.price < 0 || body.price > 999999999) {
      throw new HttpError(400, 'Ürün fiyatı geçersiz')
    }
    fields.price = body.price
  }

  required('stock')
  if ('stock' in body) {
    if (typeof body.stock !== 'number' || !Number.isInteger(body.stock) || body.stock < 0 || body.stock > 2147483647) {
      throw new HttpError(400, 'Stok adedi sıfır veya daha büyük tam sayı olmalı')
    }
    fields.stock = body.stock
  }

  if ('imageUrl' in body) {
    if (typeof body.imageUrl !== 'string' || body.imageUrl.trim() === '') {
      fields.imageUrl = null
    } else {
      if (body.imageUrl.length > 2000) throw new HttpError(400, 'Görsel adresi çok uzun')
      let parsedUrl: URL
      try {
        parsedUrl = new URL(body.imageUrl)
      } catch {
        throw new HttpError(400, 'Görsel adresi geçersiz')
      }
      if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
        throw new HttpError(400, 'Görsel adresi HTTP veya HTTPS olmalı')
      }
      fields.imageUrl = parsedUrl.toString()
    }
  }

  if ('description' in body) {
    if (typeof body.description !== 'string' || body.description.length > 4000) {
      throw new HttpError(400, 'Ürün açıklaması en fazla 4.000 karakter olabilir')
    }
    fields.description = body.description.trim()
  } else if (!partial) {
    fields.description = ''
  }

  if ('status' in body) {
    if (body.status !== 'active' && body.status !== 'draft') {
      throw new HttpError(400, 'Ürün durumu aktif veya taslak olmalı')
    }
    fields.status = body.status
  } else if (!partial) {
    fields.status = 'active'
  }

  return fields
}

function isDuplicateKey(error: unknown) {
  return typeof error === 'object' && error !== null && 'number' in error &&
    ((error as { number: number }).number === 2601 || (error as { number: number }).number === 2627)
}

async function createUser(body: Record<string, unknown>) {
  if (!validString(body.fullName, 2, 120)) throw new HttpError(400, 'Ad soyad 2-120 karakter olmalı')
  if (!validString(body.password, 12, 200)) throw new HttpError(400, 'Parola en az 12 karakter olmalı')
  const fullName = body.fullName.trim()
  const email = normalizeEmail(body.email)
  const phone = body.phone === undefined ? null : normalizePhone(body.phone)
  const role = parseRole(body.role)
  const password = hashPassword(body.password)

  try {
    const result = await mssqlPool()
      .request()
      .input('fullName', sql.NVarChar(120), fullName)
      .input('email', sql.NVarChar(254), email)
      .input('phone', sql.NVarChar(30), phone)
      .input('role', sql.VarChar(24), role)
      .input('passwordSalt', sql.VarChar(32), password.salt)
      .input('passwordHash', sql.VarChar(128), password.hash)
      .query<UserRow>(
        'INSERT INTO dbo.AppUsers (full_name, email, phone, role, password_salt, password_hash) OUTPUT INSERTED.id, INSERTED.full_name AS fullName, INSERTED.email, INSERTED.phone, INSERTED.role, INSERTED.is_active AS isActive, INSERTED.created_at AS createdAt VALUES (@fullName, @email, @phone, @role, @passwordSalt, @passwordHash)',
      )
    return mapUser(result.recordset[0])
  } catch (error) {
    if (isDuplicateKey(error)) throw new HttpError(409, 'Bu e-posta adresi zaten kayıtlı')
    throw error
  }
}

async function updateCustomerProfile(id: number, body: Record<string, unknown>) {
  if (!validString(body.fullName, 2, 120)) throw new HttpError(400, 'Ad soyad 2-120 karakter olmalı')
  const fullName = body.fullName.trim()
  const phone = normalizePhone(body.phone)
  const result = await mssqlPool()
    .request()
    .input('id', sql.Int, id)
    .input('fullName', sql.NVarChar(120), fullName)
    .input('phone', sql.NVarChar(30), phone)
    .query<UserRow>(
      'UPDATE dbo.AppUsers SET full_name = @fullName, phone = @phone, updated_at = SYSUTCDATETIME() OUTPUT INSERTED.id, INSERTED.full_name AS fullName, INSERTED.email, INSERTED.phone, INSERTED.role, INSERTED.is_active AS isActive, INSERTED.created_at AS createdAt WHERE id = @id AND role = \'customer\' AND is_active = 1',
    )
  const user = result.recordset[0]
  if (!user) throw new HttpError(404, 'Müşteri hesabı bulunamadı')
  return mapUser(user)
}

function parseProductId(value: string) {
  const productId = Number(value)
  if (!Number.isSafeInteger(productId) || productId < 1 || productId > 2147483647) {
    throw new HttpError(404, 'Ürün bulunamadı')
  }
  return productId
}

function parseAddressId(value: string) {
  const addressId = Number(value)
  if (!Number.isSafeInteger(addressId) || addressId < 1 || addressId > 2147483647) {
    throw new HttpError(404, 'Adres bulunamadı')
  }
  return addressId
}

function addressFields(body: Record<string, unknown>): AddressFields {
  if (!validString(body.label, 2, 60)) throw new HttpError(400, 'Adres başlığı 2-60 karakter olmalı')
  if (!validString(body.recipientName, 2, 120)) throw new HttpError(400, 'Alıcı adı 2-120 karakter olmalı')
  if (!validString(body.city, 2, 80)) throw new HttpError(400, 'İl 2-80 karakter olmalı')
  if (!validString(body.district, 2, 80)) throw new HttpError(400, 'İlçe 2-80 karakter olmalı')
  if (!validString(body.addressLine, 5, 500)) throw new HttpError(400, 'Adres 5-500 karakter olmalı')
  const postalCode = body.postalCode ?? ''
  if (typeof postalCode !== 'string' || postalCode.trim().length > 20) {
    throw new HttpError(400, 'Posta kodu en fazla 20 karakter olabilir')
  }

  return {
    label: body.label.trim(),
    recipientName: body.recipientName.trim(),
    phone: normalizePhone(body.phone),
    city: body.city.trim(),
    district: body.district.trim(),
    postalCode: postalCode.trim() || null,
    addressLine: body.addressLine.trim(),
  }
}

async function readAddresses(userId: number) {
  const result = await mssqlPool()
    .request()
    .input('userId', sql.Int, userId)
    .query<CustomerAddress>(
      'SELECT id, label, recipient_name AS recipientName, phone, city, district, postal_code AS postalCode, address_line AS addressLine, created_at AS createdAt FROM dbo.CustomerAddresses WHERE user_id = @userId ORDER BY created_at DESC',
    )
  return result.recordset
}

async function createAddress(userId: number, fields: AddressFields) {
  const result = await mssqlPool()
    .request()
    .input('userId', sql.Int, userId)
    .input('label', sql.NVarChar(60), fields.label)
    .input('recipientName', sql.NVarChar(120), fields.recipientName)
    .input('phone', sql.NVarChar(30), fields.phone)
    .input('city', sql.NVarChar(80), fields.city)
    .input('district', sql.NVarChar(80), fields.district)
    .input('postalCode', sql.NVarChar(20), fields.postalCode)
    .input('addressLine', sql.NVarChar(500), fields.addressLine)
    .query<CustomerAddress>(
      `INSERT INTO dbo.CustomerAddresses (user_id, label, recipient_name, phone, city, district, postal_code, address_line)
       OUTPUT INSERTED.id, INSERTED.label, INSERTED.recipient_name AS recipientName, INSERTED.phone, INSERTED.city, INSERTED.district, INSERTED.postal_code AS postalCode, INSERTED.address_line AS addressLine, INSERTED.created_at AS createdAt
       VALUES (@userId, @label, @recipientName, @phone, @city, @district, @postalCode, @addressLine)`,
    )
  return result.recordset[0]
}

async function updateAddress(userId: number, addressId: number, fields: AddressFields) {
  const result = await mssqlPool()
    .request()
    .input('userId', sql.Int, userId)
    .input('id', sql.Int, addressId)
    .input('label', sql.NVarChar(60), fields.label)
    .input('recipientName', sql.NVarChar(120), fields.recipientName)
    .input('phone', sql.NVarChar(30), fields.phone)
    .input('city', sql.NVarChar(80), fields.city)
    .input('district', sql.NVarChar(80), fields.district)
    .input('postalCode', sql.NVarChar(20), fields.postalCode)
    .input('addressLine', sql.NVarChar(500), fields.addressLine)
    .query<CustomerAddress>(
      `UPDATE dbo.CustomerAddresses
       SET label = @label, recipient_name = @recipientName, phone = @phone, city = @city,
           district = @district, postal_code = @postalCode, address_line = @addressLine,
           updated_at = SYSUTCDATETIME()
       OUTPUT INSERTED.id, INSERTED.label, INSERTED.recipient_name AS recipientName, INSERTED.phone, INSERTED.city, INSERTED.district, INSERTED.postal_code AS postalCode, INSERTED.address_line AS addressLine, INSERTED.created_at AS createdAt
       WHERE id = @id AND user_id = @userId`,
    )
  const address = result.recordset[0]
  if (!address) throw new HttpError(404, 'Adres bulunamadı')
  return address
}

async function readCart(userId: number) {
  const result = await mssqlPool()
    .request()
    .input('userId', sql.Int, userId)
    .query<CartItemRow>(
      `SELECT ci.product_id AS productId, p.name, p.category, p.price, p.stock, p.image_url AS imageUrl, ci.quantity
       FROM dbo.CartItems ci
       INNER JOIN dbo.Products p ON p.id = ci.product_id
       WHERE ci.user_id = @userId AND p.status = 'active'
       ORDER BY ci.created_at DESC`,
    )
  return result.recordset
}

async function addCartItem(userId: number, productId: number, addedQuantity: number) {
  const transaction = new sql.Transaction(mssqlPool())
  await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE)
  try {
    const productResult = await new sql.Request(transaction)
      .input('productId', sql.Int, productId)
      .query<{ stock: number; status: ProductStatus }>(
        'SELECT stock, status FROM dbo.Products WHERE id = @productId',
      )
    const product = productResult.recordset[0]
    if (!product || product.status !== 'active') throw new HttpError(404, 'Ürün bulunamadı')

    const existingResult = await new sql.Request(transaction)
      .input('userId', sql.Int, userId)
      .input('productId', sql.Int, productId)
      .query<{ quantity: number }>(
        'SELECT quantity FROM dbo.CartItems WITH (UPDLOCK, HOLDLOCK) WHERE user_id = @userId AND product_id = @productId',
      )
    const currentQuantity = existingResult.recordset[0]?.quantity ?? 0
    const quantity = currentQuantity + addedQuantity
    if (quantity > 1000) throw new HttpError(409, 'Bir üründen sepete en fazla 1.000 adet eklenebilir')
    if (quantity > product.stock) throw new HttpError(409, 'Sepetteki adet mevcut stok miktarını aşıyor')

    const cartRequest = new sql.Request(transaction)
      .input('userId', sql.Int, userId)
      .input('productId', sql.Int, productId)
      .input('quantity', sql.Int, quantity)
    if (currentQuantity === 0) {
      await cartRequest.query(
        'INSERT INTO dbo.CartItems (user_id, product_id, quantity) VALUES (@userId, @productId, @quantity)',
      )
    } else {
      await cartRequest.query(
        'UPDATE dbo.CartItems SET quantity = @quantity, updated_at = SYSUTCDATETIME() WHERE user_id = @userId AND product_id = @productId',
      )
    }
    await transaction.commit()
  } catch (error) {
    await transaction.rollback()
    throw error
  }
}

async function updateCartItem(userId: number, productId: number, quantity: number) {
  const productResult = await mssqlPool()
    .request()
    .input('productId', sql.Int, productId)
    .query<{ stock: number; status: ProductStatus }>(
      'SELECT stock, status FROM dbo.Products WHERE id = @productId',
    )
  const product = productResult.recordset[0]
  if (!product || product.status !== 'active') throw new HttpError(404, 'Ürün bulunamadı')
  if (quantity > product.stock) throw new HttpError(409, 'Sepetteki adet mevcut stok miktarını aşıyor')

  const result = await mssqlPool()
    .request()
    .input('userId', sql.Int, userId)
    .input('productId', sql.Int, productId)
    .input('quantity', sql.Int, quantity)
    .query(
      'UPDATE dbo.CartItems SET quantity = @quantity, updated_at = SYSUTCDATETIME() WHERE user_id = @userId AND product_id = @productId',
    )
  if (result.rowsAffected[0] === 0) throw new HttpError(404, 'Sepet ürünü bulunamadı')
}

async function updateUser(id: number, body: Record<string, unknown>, actor: PublicUser) {
  const currentResult = await mssqlPool()
    .request()
    .input('id', sql.Int, id)
    .query<UserRow>(
      'SELECT id, full_name AS fullName, email, role, is_active AS isActive, created_at AS createdAt FROM dbo.AppUsers WHERE id = @id',
    )
  const current = currentResult.recordset[0]
  if (!current) throw new HttpError(404, 'Kullanıcı bulunamadı')

  const updates: Array<{ column: string; input: string; type: sql.ISqlType; value: unknown }> = []
  if ('fullName' in body) {
    if (!validString(body.fullName, 2, 120)) throw new HttpError(400, 'Ad soyad 2-120 karakter olmalı')
    updates.push({ column: 'full_name', input: 'fullName', type: sql.NVarChar(120), value: body.fullName.trim() })
  }
  if ('email' in body) {
    updates.push({ column: 'email', input: 'email', type: sql.NVarChar(254), value: normalizeEmail(body.email) })
  }
  if ('role' in body) {
    updates.push({ column: 'role', input: 'role', type: sql.VarChar(24), value: parseRole(body.role) })
  }
  if ('isActive' in body) {
    updates.push({ column: 'is_active', input: 'isActive', type: sql.Bit(), value: parseActive(body.isActive) })
  }
  if ('password' in body) {
    if (!validString(body.password, 12, 200)) throw new HttpError(400, 'Parola en az 12 karakter olmalı')
    const password = hashPassword(body.password)
    updates.push({ column: 'password_salt', input: 'passwordSalt', type: sql.VarChar(32), value: password.salt })
    updates.push({ column: 'password_hash', input: 'passwordHash', type: sql.VarChar(128), value: password.hash })
  }
  if (updates.length === 0) throw new HttpError(400, 'Güncellenecek bir alan gönderin')

  const newRole = updates.find((field) => field.column === 'role')?.value ?? current.role
  const newActive = updates.find((field) => field.column === 'is_active')?.value ?? current.isActive
  if (id === actor.id && (newRole !== 'admin' || newActive !== true)) {
    throw new HttpError(409, 'Kendi yönetici hesabınızı düşüremez veya devre dışı bırakamazsınız')
  }
  if (current.role === 'admin' && current.isActive && (newRole !== 'admin' || newActive !== true)) {
    const admins = await mssqlPool()
      .request()
      .query<{ count: number }>(
        "SELECT COUNT(*) AS count FROM dbo.AppUsers WHERE role = 'admin' AND is_active = 1",
      )
    if (admins.recordset[0].count <= 1) {
      throw new HttpError(409, 'Son aktif yönetici hesabı devre dışı bırakılamaz veya rolü değiştirilemez')
    }
  }

  const request = mssqlPool().request().input('id', sql.Int, id)
  for (const field of updates) request.input(field.input, field.type, field.value)
  const setClause = updates.map((field) => `${field.column} = @${field.input}`).join(', ')
  try {
    const result = await request.query<UserRow>(
      `UPDATE dbo.AppUsers SET ${setClause}, updated_at = SYSUTCDATETIME() OUTPUT INSERTED.id, INSERTED.full_name AS fullName, INSERTED.email, INSERTED.role, INSERTED.is_active AS isActive, INSERTED.created_at AS createdAt WHERE id = @id`,
    )
    return mapUser(result.recordset[0])
  } catch (error) {
    if (isDuplicateKey(error)) throw new HttpError(409, 'Bu e-posta adresi zaten kayıtlı')
    throw error
  }
}

async function createProduct(fields: ProductFields) {
  try {
    const result = await mssqlPool()
      .request()
      .input('sku', sql.VarChar(40), fields.sku)
      .input('name', sql.NVarChar(150), fields.name)
      .input('category', sql.NVarChar(60), fields.category)
      .input('price', sql.Decimal(12, 2), fields.price)
      .input('stock', sql.Int, fields.stock)
      .input('imageUrl', sql.NVarChar(2000), fields.imageUrl ?? null)
      .input('description', sql.NVarChar(4000), fields.description ?? '')
      .input('status', sql.VarChar(12), fields.status ?? 'active')
      .query(
        `INSERT INTO dbo.Products (sku, name, category, price, stock, image_url, description, status)
         OUTPUT ${publicProductColumns().split(', ').map((column) => `INSERTED.${column}`).join(', ')}
         VALUES (@sku, @name, @category, @price, @stock, @imageUrl, @description, @status)`,
      )
    return result.recordset[0]
  } catch (error) {
    if (isDuplicateKey(error)) throw new HttpError(409, 'Bu stok kodu zaten kullanılıyor')
    throw error
  }
}

async function updateProduct(id: number, fields: ProductFields) {
  const mappings: Record<keyof ProductFields, { column: string; type: sql.ISqlType }> = {
    sku: { column: 'sku', type: sql.VarChar(40) },
    name: { column: 'name', type: sql.NVarChar(150) },
    category: { column: 'category', type: sql.NVarChar(60) },
    price: { column: 'price', type: sql.Decimal(12, 2) },
    stock: { column: 'stock', type: sql.Int() },
    imageUrl: { column: 'image_url', type: sql.NVarChar(2000) },
    description: { column: 'description', type: sql.NVarChar(4000) },
    status: { column: 'status', type: sql.VarChar(12) },
  }
  const entries = Object.entries(fields) as Array<[keyof ProductFields, ProductFields[keyof ProductFields]]>
  if (entries.length === 0) throw new HttpError(400, 'Güncellenecek bir alan gönderin')

  const request = mssqlPool().request().input('id', sql.Int, id)
  for (const [key, value] of entries) {
    const mapping = mappings[key]
    request.input(key, mapping.type, value)
  }
  const setClause = entries.map(([key]) => `${mappings[key].column} = @${key}`).join(', ')
  try {
    const result = await request.query(
      `UPDATE dbo.Products SET ${setClause}, updated_at = SYSUTCDATETIME() OUTPUT ${publicProductColumns().split(', ').map((column) => `INSERTED.${column}`).join(', ')} WHERE id = @id`,
    )
    if (!result.recordset[0]) throw new HttpError(404, 'Ürün bulunamadı')
    return result.recordset[0]
  } catch (error) {
    if (error instanceof HttpError) throw error
    if (isDuplicateKey(error)) throw new HttpError(409, 'Bu stok kodu zaten kullanılıyor')
    throw error
  }
}

async function handle(request: IncomingMessage, response: ServerResponse) {
  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`)
  const method = request.method ?? 'GET'

  if (method === 'GET' && url.pathname === '/api/health') {
    sendJson(response, 200, { status: 'ok' })
    return
  }

  if (method === 'POST' && url.pathname === '/api/auth/register') {
    enforceAuthenticationRateLimit(request)
    const body = await readJson(request)
    if (!('phone' in body)) throw new HttpError(400, 'Telefon numarası zorunludur')
    const user = await createUser({ ...body, role: 'customer' })
    clearAuthenticationRateLimit(request)
    response.setHeader(
      'Set-Cookie',
      sessionCookie(createSessionToken(user.id, requiredEnv('SESSION_SECRET')), sessionDurationSeconds),
    )
    sendJson(response, 201, { user })
    return
  }

  if (method === 'POST' && url.pathname === '/api/auth/login') {
    enforceAuthenticationRateLimit(request)
    const body = await readJson(request)
    const email = normalizeEmail(body.email)
    if (typeof body.password !== 'string' || body.password.length > 200) {
      throw new HttpError(401, 'E-posta veya parola hatalı')
    }
    const result = await mssqlPool()
      .request()
      .input('email', sql.NVarChar(254), email)
      .query<UserRow>(
        'SELECT id, full_name AS fullName, email, phone, role, is_active AS isActive, password_salt AS passwordSalt, password_hash AS passwordHash, created_at AS createdAt FROM dbo.AppUsers WHERE email = @email',
      )
    const user = result.recordset[0]
    if (!user || !user.isActive || !verifyPassword(body.password, user.passwordSalt ?? '', user.passwordHash ?? '')) {
      throw new HttpError(401, 'E-posta veya parola hatalı')
    }
    clearAuthenticationRateLimit(request)
    response.setHeader(
      'Set-Cookie',
      sessionCookie(createSessionToken(user.id, requiredEnv('SESSION_SECRET')), sessionDurationSeconds),
    )
    sendJson(response, 200, { user: mapUser(user) })
    return
  }

  if (method === 'POST' && url.pathname === '/api/auth/logout') {
    response.setHeader('Set-Cookie', sessionCookie('', 0))
    sendEmpty(response, 204)
    return
  }

  if (method === 'GET' && url.pathname === '/api/auth/me') {
    sendJson(response, 200, { user: await requireUser(request) })
    return
  }

  if (method === 'PATCH' && url.pathname === '/api/auth/profile') {
    const actor = await requireUser(request)
    if (actor.role !== 'customer') throw new HttpError(403, 'Bu işlem yalnızca müşteri hesapları içindir')
    sendJson(response, 200, { user: await updateCustomerProfile(actor.id, await readJson(request)) })
    return
  }

  if (method === 'GET' && url.pathname === '/api/addresses') {
    const actor = await requireCustomer(request)
    sendJson(response, 200, { addresses: await readAddresses(actor.id) })
    return
  }

  if (method === 'POST' && url.pathname === '/api/addresses') {
    const actor = await requireCustomer(request)
    const address = await createAddress(actor.id, addressFields(await readJson(request)))
    sendJson(response, 201, { address })
    return
  }

  const addressMatch = url.pathname.match(/^\/api\/addresses\/(\d+)$/)
  if (addressMatch && (method === 'PATCH' || method === 'DELETE')) {
    const actor = await requireCustomer(request)
    const addressId = parseAddressId(addressMatch[1])
    if (method === 'DELETE') {
      const result = await mssqlPool()
        .request()
        .input('userId', sql.Int, actor.id)
        .input('id', sql.Int, addressId)
        .query('DELETE FROM dbo.CustomerAddresses WHERE id = @id AND user_id = @userId')
      if (result.rowsAffected[0] === 0) throw new HttpError(404, 'Adres bulunamadı')
      sendEmpty(response, 204)
      return
    }
    const address = await updateAddress(actor.id, addressId, addressFields(await readJson(request)))
    sendJson(response, 200, { address })
    return
  }

  if (method === 'GET' && url.pathname === '/api/cart') {
    const actor = await requireCustomer(request)
    const items = await readCart(actor.id)
    sendJson(response, 200, {
      items,
      cartCount: items.reduce((count, item) => count + item.quantity, 0),
    })
    return
  }

  if (method === 'POST' && url.pathname === '/api/cart/items') {
    const actor = await requireCustomer(request)
    const body = await readJson(request)
    const productId = body.productId
    const quantity = body.quantity ?? 1
    if (
      typeof productId !== 'number' ||
      !Number.isInteger(productId) ||
      productId < 1 ||
      productId > 2147483647
    ) {
      throw new HttpError(400, 'Ürün numarası geçersiz')
    }
    if (
      typeof quantity !== 'number' ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 1000
    ) {
      throw new HttpError(400, 'Ürün adedi 1-1.000 arasında bir tam sayı olmalı')
    }
    await addCartItem(actor.id, productId, quantity)
    const items = await readCart(actor.id)
    sendJson(response, 201, {
      cartCount: items.reduce((count, item) => count + item.quantity, 0),
    })
    return
  }

  const cartItemMatch = url.pathname.match(/^\/api\/cart\/items\/(\d+)$/)
  if (cartItemMatch && (method === 'PATCH' || method === 'DELETE')) {
    const actor = await requireCustomer(request)
    const productId = parseProductId(cartItemMatch[1])
    if (method === 'DELETE') {
      await mssqlPool()
        .request()
        .input('userId', sql.Int, actor.id)
        .input('productId', sql.Int, productId)
        .query('DELETE FROM dbo.CartItems WHERE user_id = @userId AND product_id = @productId')
      sendEmpty(response, 204)
      return
    }
    const body = await readJson(request)
    if (
      typeof body.quantity !== 'number' ||
      !Number.isInteger(body.quantity) ||
      body.quantity < 1 ||
      body.quantity > 1000
    ) {
      throw new HttpError(400, 'Ürün adedi 1-1.000 arasında bir tam sayı olmalı')
    }
    await updateCartItem(actor.id, productId, body.quantity)
    sendJson(response, 200, { cartCount: (await readCart(actor.id)).reduce((count, item) => count + item.quantity, 0) })
    return
  }

  if (method === 'GET' && url.pathname === '/api/favorites') {
    const actor = await requireCustomer(request)
    const result = await mssqlPool()
      .request()
      .input('userId', sql.Int, actor.id)
      .query<FavoriteProductRow>(
        `SELECT p.id AS productId, p.name, p.category, p.price, p.stock, p.image_url AS imageUrl
         FROM dbo.FavoriteProducts fp
         INNER JOIN dbo.Products p ON p.id = fp.product_id
         WHERE fp.user_id = @userId AND p.status = 'active'
         ORDER BY fp.created_at DESC`,
      )
    sendJson(response, 200, {
      products: result.recordset,
      productIds: result.recordset.map((product) => product.productId),
    })
    return
  }

  const favoriteMatch = url.pathname.match(/^\/api\/favorites\/(\d+)$/)
  if (favoriteMatch && (method === 'POST' || method === 'DELETE')) {
    const actor = await requireCustomer(request)
    const productId = parseProductId(favoriteMatch[1])
    if (method === 'DELETE') {
      await mssqlPool()
        .request()
        .input('userId', sql.Int, actor.id)
        .input('productId', sql.Int, productId)
        .query('DELETE FROM dbo.FavoriteProducts WHERE user_id = @userId AND product_id = @productId')
      sendEmpty(response, 204)
      return
    }
    const productResult = await mssqlPool()
      .request()
      .input('productId', sql.Int, productId)
      .query<{ id: number }>(
        "SELECT id FROM dbo.Products WHERE id = @productId AND status = 'active'",
      )
    if (!productResult.recordset[0]) throw new HttpError(404, 'Ürün bulunamadı')
    try {
      await mssqlPool()
        .request()
        .input('userId', sql.Int, actor.id)
        .input('productId', sql.Int, productId)
        .query(
          'INSERT INTO dbo.FavoriteProducts (user_id, product_id) SELECT @userId, @productId WHERE NOT EXISTS (SELECT 1 FROM dbo.FavoriteProducts WHERE user_id = @userId AND product_id = @productId)',
        )
    } catch (error) {
      if (!isDuplicateKey(error)) throw error
    }
    sendEmpty(response, 204)
    return
  }

  if (method === 'GET' && url.pathname === '/api/products') {
    const result = await mssqlPool()
      .request()
      .query(
        `SELECT ${storefrontProductColumns()} FROM dbo.Products WHERE status = 'active' ORDER BY created_at DESC`,
      )
    sendJson(response, 200, { products: result.recordset })
    return
  }

  const storefrontProductMatch = url.pathname.match(/^\/api\/products\/(\d+)$/)
  if (method === 'GET' && storefrontProductMatch) {
    const productId = parseProductId(storefrontProductMatch[1])
    const result = await mssqlPool()
      .request()
      .input('id', sql.Int, productId)
      .query(
        `SELECT ${storefrontProductColumns()} FROM dbo.Products WHERE id = @id AND status = 'active'`,
      )
    const product = result.recordset[0]
    if (!product) throw new HttpError(404, 'Ürün bulunamadı')
    sendJson(response, 200, { product })
    return
  }

  if (url.pathname === '/api/admin/users' && method === 'GET') {
    const actor = await requireUser(request)
    requirePermission(actor, 'users:manage')
    const result = await mssqlPool()
      .request()
      .query<UserRow>(
        'SELECT id, full_name AS fullName, email, role, is_active AS isActive, created_at AS createdAt FROM dbo.AppUsers ORDER BY created_at DESC',
      )
    sendJson(response, 200, { users: result.recordset.map(mapUser) })
    return
  }

  if (url.pathname === '/api/admin/users' && method === 'POST') {
    const actor = await requireUser(request)
    requirePermission(actor, 'users:manage')
    sendJson(response, 201, { user: await createUser(await readJson(request)) })
    return
  }

  const userMatch = url.pathname.match(/^\/api\/admin\/users\/(\d+)$/)
  if (userMatch && method === 'PATCH') {
    const actor = await requireUser(request)
    requirePermission(actor, 'users:manage')
    sendJson(response, 200, {
      user: await updateUser(Number(userMatch[1]), await readJson(request), actor),
    })
    return
  }

  if (url.pathname === '/api/admin/products' && method === 'GET') {
    const actor = await requireUser(request)
    requirePermission(actor, 'products:manage')
    const result = await mssqlPool()
      .request()
      .query(
        `SELECT ${publicProductColumns()} FROM dbo.Products ORDER BY updated_at DESC, id DESC`,
      )
    sendJson(response, 200, { products: result.recordset })
    return
  }

  if (url.pathname === '/api/admin/products' && method === 'POST') {
    const actor = await requireUser(request)
    requirePermission(actor, 'products:manage')
    sendJson(response, 201, {
      product: await createProduct(productFields(await readJson(request), false)),
    })
    return
  }

  const productMatch = url.pathname.match(/^\/api\/admin\/products\/(\d+)$/)
  if (productMatch && method === 'PATCH') {
    const actor = await requireUser(request)
    requirePermission(actor, 'products:manage')
    sendJson(response, 200, {
      product: await updateProduct(Number(productMatch[1]), productFields(await readJson(request), true)),
    })
    return
  }

  if (productMatch && method === 'DELETE') {
    const actor = await requireUser(request)
    requirePermission(actor, 'products:manage')
    const result = await mssqlPool()
      .request()
      .input('id', sql.Int, Number(productMatch[1]))
      .query('DELETE FROM dbo.Products WHERE id = @id')
    if (result.rowsAffected[0] === 0) throw new HttpError(404, 'Ürün bulunamadı')
    sendEmpty(response, 204)
    return
  }

  throw new HttpError(404, 'Uç nokta bulunamadı')
}

async function initializeDatabase() {
  const serverName = requiredEnv('MSSQL_SERVER')
  const database = requiredEnv('MSSQL_DATABASE')
  const user = requiredEnv('MSSQL_USER')
  const password = requiredEnv('MSSQL_PASSWORD')
  const port = process.env.MSSQL_PORT ? Number(process.env.MSSQL_PORT) : 1433
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('MSSQL_PORT 1-65535 arasında bir sayı olmalı')
  }
  if (!SESSION_SECRET || SESSION_SECRET.length < 32) {
    throw new Error('SESSION_SECRET en az 32 karakter olmalı')
  }

  pool = await new sql.ConnectionPool({
    server: serverName,
    port,
    database,
    user,
    password,
    options: {
      encrypt: process.env.MSSQL_ENCRYPT !== 'false',
      trustServerCertificate: process.env.MSSQL_TRUST_SERVER_CERTIFICATE === 'true',
    },
    connectionTimeout: 15000,
    requestTimeout: 15000,
    pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
  }).connect()

  await pool.request().query(`
    IF OBJECT_ID(N'dbo.AppUsers', N'U') IS NULL
    BEGIN
      CREATE TABLE dbo.AppUsers (
        id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        full_name NVARCHAR(120) NOT NULL,
        email NVARCHAR(254) NOT NULL UNIQUE,
        phone NVARCHAR(30) NULL,
        role VARCHAR(24) NOT NULL CHECK (role IN ('admin', 'product_manager', 'customer')),
        password_salt VARCHAR(32) NOT NULL,
        password_hash VARCHAR(128) NOT NULL,
        is_active BIT NOT NULL CONSTRAINT DF_AppUsers_is_active DEFAULT (1),
        created_at DATETIME2 NOT NULL CONSTRAINT DF_AppUsers_created_at DEFAULT SYSUTCDATETIME(),
        updated_at DATETIME2 NOT NULL CONSTRAINT DF_AppUsers_updated_at DEFAULT SYSUTCDATETIME()
      )
    END;
    IF COL_LENGTH(N'dbo.AppUsers', N'phone') IS NULL
      ALTER TABLE dbo.AppUsers ADD phone NVARCHAR(30) NULL;
    IF OBJECT_ID(N'dbo.Products', N'U') IS NULL
    BEGIN
      CREATE TABLE dbo.Products (
        id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        sku VARCHAR(40) NOT NULL UNIQUE,
        name NVARCHAR(150) NOT NULL,
        category NVARCHAR(60) NOT NULL,
        price DECIMAL(12,2) NOT NULL CHECK (price >= 0),
        stock INT NOT NULL CHECK (stock >= 0),
        image_url NVARCHAR(2000) NULL,
        description NVARCHAR(4000) NOT NULL CONSTRAINT DF_Products_description DEFAULT (N''),
        status VARCHAR(12) NOT NULL CONSTRAINT DF_Products_status DEFAULT ('active') CHECK (status IN ('active', 'draft')),
        created_at DATETIME2 NOT NULL CONSTRAINT DF_Products_created_at DEFAULT SYSUTCDATETIME(),
        updated_at DATETIME2 NOT NULL CONSTRAINT DF_Products_updated_at DEFAULT SYSUTCDATETIME()
      )
    END;
    IF OBJECT_ID(N'dbo.CartItems', N'U') IS NULL
    BEGIN
      CREATE TABLE dbo.CartItems (
        user_id INT NOT NULL,
        product_id INT NOT NULL,
        quantity INT NOT NULL CHECK (quantity BETWEEN 1 AND 1000),
        created_at DATETIME2 NOT NULL CONSTRAINT DF_CartItems_created_at DEFAULT SYSUTCDATETIME(),
        updated_at DATETIME2 NOT NULL CONSTRAINT DF_CartItems_updated_at DEFAULT SYSUTCDATETIME(),
        CONSTRAINT PK_CartItems PRIMARY KEY (user_id, product_id),
        CONSTRAINT FK_CartItems_AppUsers FOREIGN KEY (user_id) REFERENCES dbo.AppUsers(id) ON DELETE CASCADE,
        CONSTRAINT FK_CartItems_Products FOREIGN KEY (product_id) REFERENCES dbo.Products(id) ON DELETE CASCADE
      )
    END;
    IF OBJECT_ID(N'dbo.FavoriteProducts', N'U') IS NULL
    BEGIN
      CREATE TABLE dbo.FavoriteProducts (
        user_id INT NOT NULL,
        product_id INT NOT NULL,
        created_at DATETIME2 NOT NULL CONSTRAINT DF_FavoriteProducts_created_at DEFAULT SYSUTCDATETIME(),
        CONSTRAINT PK_FavoriteProducts PRIMARY KEY (user_id, product_id),
        CONSTRAINT FK_FavoriteProducts_AppUsers FOREIGN KEY (user_id) REFERENCES dbo.AppUsers(id) ON DELETE CASCADE,
        CONSTRAINT FK_FavoriteProducts_Products FOREIGN KEY (product_id) REFERENCES dbo.Products(id) ON DELETE CASCADE
      )
    END;
    IF OBJECT_ID(N'dbo.CustomerAddresses', N'U') IS NULL
    BEGIN
      CREATE TABLE dbo.CustomerAddresses (
        id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        user_id INT NOT NULL,
        label NVARCHAR(60) NOT NULL,
        recipient_name NVARCHAR(120) NOT NULL,
        phone NVARCHAR(30) NOT NULL,
        city NVARCHAR(80) NOT NULL,
        district NVARCHAR(80) NOT NULL,
        postal_code NVARCHAR(20) NULL,
        address_line NVARCHAR(500) NOT NULL,
        created_at DATETIME2 NOT NULL CONSTRAINT DF_CustomerAddresses_created_at DEFAULT SYSUTCDATETIME(),
        updated_at DATETIME2 NOT NULL CONSTRAINT DF_CustomerAddresses_updated_at DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_CustomerAddresses_AppUsers FOREIGN KEY (user_id) REFERENCES dbo.AppUsers(id) ON DELETE CASCADE
      )
    END;
  `)

  const adminCount = await pool
    .request()
    .query<{ count: number }>(
      "SELECT COUNT(*) AS count FROM dbo.AppUsers WHERE role = 'admin' AND is_active = 1",
    )
  if (adminCount.recordset[0].count === 0) {
    const email = requiredEnv('ADMIN_EMAIL').toLowerCase()
    const fullName = process.env.ADMIN_NAME?.trim() || 'KARTON Yönetici'
    const adminPassword = requiredEnv('ADMIN_PASSWORD')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('ADMIN_EMAIL geçerli bir e-posta adresi olmalı')
    }
    if (adminPassword.length < 12) {
      throw new Error('İlk yönetici parolası en az 12 karakter olmalı')
    }
    const passwordData = hashPassword(adminPassword)
    await pool
      .request()
      .input('fullName', sql.NVarChar(120), fullName)
      .input('email', sql.NVarChar(254), email)
      .input('passwordSalt', sql.VarChar(32), passwordData.salt)
      .input('passwordHash', sql.VarChar(128), passwordData.hash)
      .query(
        "INSERT INTO dbo.AppUsers (full_name, email, role, password_salt, password_hash) VALUES (@fullName, @email, 'admin', @passwordSalt, @passwordHash)",
      )
    console.info(`İlk admin hesabı oluşturuldu: ${email}`)
  }

  if (process.env.SEED_DEMO_PRODUCTS === 'true') {
    const productCount = await pool
      .request()
      .query<{ count: number }>('SELECT COUNT(*) AS count FROM dbo.Products')
    if (productCount.recordset[0].count === 0) {
      const sampleProducts = [
        ['NUV-KLT-001', 'Ivory comfort koltuk', 'Oturma Odası', 16900, 8, 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=85', 'Doğal dokulu, konforlu oturma odası koltuğu.'],
        ['NUV-AYD-002', 'Askın akustik lamba', 'Aydınlatma', 4750, 14, 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=85', 'Yumuşak ışık sağlayan modern aydınlatma.'],
        ['NUV-MAS-003', 'Oria doğal ahşap masa', 'Yemek Odası', 22800, 5, 'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=900&q=85', 'Doğal ahşaptan üretilen yemek masası.'],
        ['NUV-KLT-004', 'Cloud peluş koltuk', 'Oturma Odası', 13850, 6, 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=900&q=85', 'Yumuşak dokulu, geniş oturumlu koltuk.'],
      ] as const
      for (const [sku, name, category, price, stock, imageUrl, description] of sampleProducts) {
        await pool
          .request()
          .input('sku', sql.VarChar(40), sku)
          .input('name', sql.NVarChar(150), name)
          .input('category', sql.NVarChar(60), category)
          .input('price', sql.Decimal(12, 2), price)
          .input('stock', sql.Int, stock)
          .input('imageUrl', sql.NVarChar(2000), imageUrl)
          .input('description', sql.NVarChar(4000), description)
          .query(
            "INSERT INTO dbo.Products (sku, name, category, price, stock, image_url, description) VALUES (@sku, @name, @category, @price, @stock, @imageUrl, @description)",
          )
      }
    }
  }
}

async function start() {
  await initializeDatabase()
  const port = Number(process.env.API_PORT ?? 3001)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('API_PORT 1-65535 arasında bir sayı olmalı')
  }
  const server = createServer((request, response) => {
    void handle(request, response).catch((error: unknown) => {
      if (error instanceof HttpError) {
        sendJson(response, error.status, { error: error.message })
        return
      }
      console.error('[api]', error)
      if (!response.headersSent) sendJson(response, 500, { error: 'Sunucu hatası oluştu' })
      else response.destroy()
    })
  })

  server.listen(port, '127.0.0.1', () => {
    console.info(`KARTON API hazır: http://127.0.0.1:${port}`)
  })

  const close = () => {
    server.close(() => {
      void mssqlPool().close()
    })
  }
  process.once('SIGINT', close)
  process.once('SIGTERM', close)
}

start().catch((error: unknown) => {
  console.error('[api] Başlatılamadı:', error)
  process.exitCode = 1
})
