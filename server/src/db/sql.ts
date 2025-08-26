import { PrismaClient } from '../../../prisma/generated/client-sql/index.js';

export const prismaSql = new PrismaClient();

export async function insertSqlRecordsFromObjects(objects: unknown[]): Promise<number> {
	let inserted = 0;
	for (const obj of objects) {
		await prismaSql.record.create({ data: { payload: JSON.stringify(obj) } });
		inserted += 1;
	}
	return inserted;
}

export async function listSqlRecords(limit = 50) {
	const rows = await prismaSql.record.findMany({ orderBy: { createdAt: 'desc' }, take: limit });
	return rows.map(r => ({ id: r.id, payload: JSON.parse(r.payload), createdAt: r.createdAt }));
}