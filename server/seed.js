import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'
import { prismaSql, prismaMongo } from './prismaClients.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

async function readJson(filePath) {
  const resolved = path.isAbsolute(filePath) ? filePath : path.join(process.cwd(), filePath)
  const raw = await fs.readFile(resolved, 'utf8')
  return JSON.parse(raw)
}

async function seedData(dataset, options = { truncate: true, targets: { sql: true, mongo: true } }) {
  const targets = { sql: true, mongo: true, ...(options.targets || {}) }
  const isArray = Array.isArray(dataset)
  const recordsArray = isArray ? dataset : [dataset]

  const result = { sqlInserted: 0, mongoInserted: 0, errors: {} }

  if (targets.sql && options.truncate) {
    try { await prismaSql.record.deleteMany() } catch (e) { result.errors.sql = String(e) }
  }
  if (targets.mongo && options.truncate) {
    try { await prismaMongo.record.deleteMany() } catch (e) { result.errors.mongo = String(e) }
  }

  if (targets.sql) {
    try {
      const r = await prismaSql.record.createMany({ data: recordsArray.map((r) => ({ data: r })) })
      result.sqlInserted = r.count
    } catch (e) { result.errors.sql = String(e) }
  }
  if (targets.mongo) {
    try {
      const r = await prismaMongo.record.createMany({ data: recordsArray.map((r) => ({ data: r })) })
      result.mongoInserted = r.count
    } catch (e) { result.errors.mongo = String(e) }
  }

  return result
}

async function seedFromFile(filePath, options = { truncate: true, targets: { sql: true, mongo: true } }) {
  const dataFile = path.isAbsolute(filePath) ? filePath : path.join(process.cwd(), filePath)
  const dataset = await readJson(dataFile)
  return seedData(dataset, options)
}

export { readJson, seedData, seedFromFile }