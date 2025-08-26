import 'dotenv/config'
import express from 'express'
import path from 'path'
import { fileURLToPath } from 'url'
import { encryptForSession, getPublicKeyPem, initSession } from './crypto.js'
import { prismaSql, prismaMongo } from './prismaClients.js'

const app = express()
app.use(express.json({ limit: '2mb' }))

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000

app.get('/api/health', (_req, res) => {
  res.json({ ok: true })
})

app.get('/api/public-key', (_req, res) => {
  res.type('text/plain').send(getPublicKeyPem())
})

app.post('/api/session', (req, res) => {
  try {
    const { encryptedKey } = req.body || {}
    if (!encryptedKey) {
      return res.status(400).json({ error: 'encryptedKey required' })
    }
    const sessionId = initSession(encryptedKey)
    res.json({ sessionId })
  } catch (err) {
    res.status(400).json({ error: 'Invalid key exchange' })
  }
})

app.post('/api/seed', async (req, res) => {
  try {
    const dataFile = process.env.DATA_FILE || path.join(__dirname, 'data', 'sample.json')
    const { seedFromFile } = await import('./seed.js')
    const target = (req.query.target || 'both').toString()
    const targets = target === 'sql' ? { sql: true, mongo: false } : target === 'mongo' ? { sql: false, mongo: true } : { sql: true, mongo: true }
    const result = await seedFromFile(dataFile, { truncate: true, targets })
    res.json({ ok: true, ...result })
  } catch (err) {
    res.status(500).json({ error: 'Seed failed', details: String(err) })
  }
})

app.get('/api/records', async (req, res) => {
  try {
    const db = (req.query.db || 'sql').toString()
    const sessionId = req.header('x-session-id')
    if (!sessionId) return res.status(401).json({ error: 'x-session-id required' })

    const client = db === 'mongo' ? prismaMongo : prismaSql
    const records = await client.record.findMany({ orderBy: { createdAt: 'desc' } })

    const payload = { count: records.length, records }
    const encrypted = encryptForSession(sessionId, payload)
    res.json(encrypted)
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch records' })
  }
})

app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`)
})