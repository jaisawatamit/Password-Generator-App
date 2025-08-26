import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { insertSqlRecordsFromObjects, prismaSql } from '../src/db/sql.js';
import { insertMongoRecordsFromObjects, prismaMongo } from '../src/db/mongo.js';

async function main() {
	const __filename = fileURLToPath(import.meta.url);
	const __dirname = path.dirname(__filename);
	const argPath = process.argv[2];
	const jsonPath = argPath ? path.resolve(argPath) : path.resolve(__dirname, '../data/sample.json');
	const raw = await fs.readFile(jsonPath, 'utf8');
	const data = JSON.parse(raw);
	if (!Array.isArray(data)) {
		throw new Error('JSON must be an array of objects');
	}
	console.log(`Loaded ${data.length} records from ${jsonPath}`);

	const insertedSql = await insertSqlRecordsFromObjects(data);
	console.log(`Inserted into SQLite: ${insertedSql}`);

	try {
		const insertedMongo = await insertMongoRecordsFromObjects(data);
		console.log(`Inserted into MongoDB: ${insertedMongo}`);
	} catch (e: any) {
		console.warn('MongoDB insertion failed (is MongoDB running and env configured?)');
		console.warn(e?.message || e);
	}
}

main()
	.catch((e) => { console.error(e); process.exitCode = 1; })
	.finally(async () => {
		await Promise.allSettled([
			prismaSql.$disconnect(),
			prismaMongo.$disconnect(),
		]);
	});