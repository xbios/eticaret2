import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto'

const SESSION_SECONDS = 60 * 60 * 8
const PASSWORD_KEY_LENGTH = 64

export type SessionClaims = {
  userId: number
  exp: number
}

export function hashPassword(password: string, salt = randomBytes(16).toString('hex')) {
  const hash = scryptSync(password, salt, PASSWORD_KEY_LENGTH).toString('hex')
  return { salt, hash }
}

export function verifyPassword(password: string, salt: string, expectedHash: string) {
  const actual = scryptSync(password, salt, PASSWORD_KEY_LENGTH)
  const expected = Buffer.from(expectedHash, 'hex')
  return expected.length === actual.length && timingSafeEqual(actual, expected)
}

export function createSessionToken(
  userId: number,
  secret: string,
  now = Date.now(),
) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
  const payload = Buffer.from(
    JSON.stringify({ userId, exp: Math.floor(now / 1000) + SESSION_SECONDS }),
  ).toString('base64url')
  const unsignedToken = `${header}.${payload}`
  const signature = createHmac('sha256', secret).update(unsignedToken).digest('base64url')
  return `${unsignedToken}.${signature}`
}

export function verifySessionToken(
  token: string,
  secret: string,
  now = Date.now(),
): SessionClaims | null {
  const [headerPart, payloadPart, signature, extra] = token.split('.')
  if (!headerPart || !payloadPart || !signature || extra !== undefined) return null

  const unsignedToken = `${headerPart}.${payloadPart}`
  const expectedSignature = createHmac('sha256', secret)
    .update(unsignedToken)
    .digest()
  let actualSignature: Buffer
  try {
    actualSignature = Buffer.from(signature, 'base64url')
  } catch {
    return null
  }
  if (
    actualSignature.length !== expectedSignature.length ||
    !timingSafeEqual(actualSignature, expectedSignature)
  ) {
    return null
  }

  try {
    const header = JSON.parse(Buffer.from(headerPart, 'base64url').toString('utf8')) as {
      alg?: string
    }
    const claims = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8')) as {
      userId?: unknown
      exp?: unknown
    }
    if (
      header.alg !== 'HS256' ||
      !Number.isInteger(claims.userId) ||
      !Number.isInteger(claims.exp) ||
      (claims.exp as number) <= Math.floor(now / 1000)
    ) {
      return null
    }
    return { userId: claims.userId as number, exp: claims.exp as number }
  } catch {
    return null
  }
}

export const sessionDurationSeconds = SESSION_SECONDS
