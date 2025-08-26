import crypto from 'crypto'

const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
})

const sessionIdToKeyBytes = new Map()

function getPublicKeyPem() {
  return publicKey
}

function initSession(encryptedKeyBase64) {
  const encryptedKey = Buffer.from(encryptedKeyBase64, 'base64')
  const aesKeyRaw = crypto.privateDecrypt(
    {
      key: privateKey,
      padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: 'sha256'
    },
    encryptedKey
  )
  if (aesKeyRaw.length !== 32) {
    throw new Error('AES key must be 32 bytes (256-bit)')
  }
  const sessionId = crypto.randomUUID()
  const expiresAt = Date.now() + 10 * 60 * 1000
  sessionIdToKeyBytes.set(sessionId, { key: aesKeyRaw, expiresAt })
  return sessionId
}

function getSessionKey(sessionId) {
  const entry = sessionIdToKeyBytes.get(sessionId)
  if (!entry) return null
  if (entry.expiresAt < Date.now()) {
    sessionIdToKeyBytes.delete(sessionId)
    return null
  }
  return entry.key
}

function cleanupExpiredSessions() {
  const now = Date.now()
  for (const [sid, { expiresAt }] of sessionIdToKeyBytes.entries()) {
    if (expiresAt < now) sessionIdToKeyBytes.delete(sid)
  }
}
setInterval(cleanupExpiredSessions, 60 * 1000).unref()

function encryptForSession(sessionId, jsonSerializable) {
  const key = getSessionKey(sessionId)
  if (!key) throw new Error('Invalid or expired session')
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
  const plaintext = Buffer.from(JSON.stringify(jsonSerializable), 'utf8')
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()])
  const authTag = cipher.getAuthTag()
  const ctWithTag = Buffer.concat([ciphertext, authTag])
  return {
    iv: iv.toString('base64'),
    ciphertext: ctWithTag.toString('base64')
  }
}

export { getPublicKeyPem, initSession, encryptForSession }