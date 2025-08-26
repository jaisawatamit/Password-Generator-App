import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { prismaPg, prismaMongo, disconnectPrisma } from '../prisma/clients';

async function main() {
	const dataPath = process.env.DATA_JSON_PATH || './data/source.json';
	const absPath = path.isAbsolute(dataPath) ? dataPath : path.join(process.cwd(), dataPath);
	if (!fs.existsSync(absPath)) {
		throw new Error(`DATA_JSON_PATH not found at ${absPath}`);
	}
	const raw = fs.readFileSync(absPath, 'utf8');
	let parsed: unknown;
	try {
		parsed = JSON.parse(raw);
	} catch (e) {
		throw new Error('Invalid JSON in data file');
	}
	const items: any[] = Array.isArray(parsed) ? parsed : [parsed];
	console.log(`Seeding ${items.length} records to Postgres and Mongo...`);

	await prismaPg.record.deleteMany();
	await prismaMongo.record.deleteMany();

	const mapped = items.map((it) => ({ data: it }));
	await prismaPg.record.createMany({ data: mapped });
	await prismaMongo.record.createMany({ data: mapped });

	console.log('Seeding complete.');
}

main()
	.catch((e) => {
		console.error(e);
		process.exitCode = 1;
	})
	.finally(async () => {
		await disconnectPrisma();
	});