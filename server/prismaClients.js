import { PrismaClient as PrismaSqlClient } from '@prisma/client-sql'
import { PrismaClient as PrismaMongoClient } from '@prisma/client-mongo'

const prismaSql = new PrismaSqlClient()
const prismaMongo = new PrismaMongoClient()

export { prismaSql, prismaMongo }