import { PrismaClient as PrismaClientPostgres } from '../prisma/generated/postgres';
import { PrismaClient as PrismaClientMongo } from '../prisma/generated/mongo';

export const prismaPg = new PrismaClientPostgres();
export const prismaMongo = new PrismaClientMongo();

export async function disconnectPrisma() {
	await Promise.allSettled([
		prismaPg.$disconnect(),
		prismaMongo.$disconnect(),
	]);
}