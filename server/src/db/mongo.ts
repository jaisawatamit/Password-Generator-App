import { PrismaClient } from '../../../prisma/generated/client-mongo/index.js';

export const prismaMongo = new PrismaClient();

export async function insertMongoRecordsFromObjects(objects: unknown[]): Promise<number> {
	let inserted = 0;
	for (const obj of objects) {
		await prismaMongo.record.create({ data: { payload: obj as any } });
		inserted += 1;
	}
	return inserted;
}

export async function listMongoRecords(limit = 50) {
	const rows = await prismaMongo.record.findMany({ orderBy: { createdAt: 'desc' }, take: limit });
	return rows.map(r => ({ id: r.id, payload: r.payload, createdAt: r.createdAt }));
}