import 'dotenv/config'
import { seedFromFile } from './seed.js'
import { prismaSql, prismaMongo } from './prismaClients.js'

async function main() {
  const file = process.env.DATA_FILE
  if (!file) {
    console.error('DATA_FILE env is required')
    process.exit(1)
  }
  const res = await seedFromFile(file, { truncate: true })
  console.log('Seed completed:', res)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prismaSql.$disconnect()
    await prismaMongo.$disconnect()
  })