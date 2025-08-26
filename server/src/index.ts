import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { encryptToBase64 } from './crypto.js';
import { listSqlRecords, prismaSql } from './db/sql.js';
import { listMongoRecords, prismaMongo } from './db/mongo.js';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = Number(process.env.PORT ?? 4000);
const ENCRYPTION_KEY_BASE64 = process.env.ENCRYPTION_KEY_BASE64 ?? '';
if (!ENCRYPTION_KEY_BASE64) {
	console.warn('WARNING: ENCRYPTION_KEY_BASE64 is not set. API will not start.');
}

app.get('/health', (_req, res) => {
	res.json({ ok: true });
});

app.get('/api/records', async (_req, res) => {
	try {
		if (!ENCRYPTION_KEY_BASE64) {
			return res.status(500).json({ error: 'Server encryption key not configured' });
		}
		const sqlPromise = listSqlRecords(100);
		const mongoPromise = (async () => {
			try { return await listMongoRecords(100); } catch { return []; }
		})();
		const [sqlRecords, mongoRecords] = await Promise.all([sqlPromise, mongoPromise]);
		const payload = JSON.stringify({ sql: sqlRecords, mongo: mongoRecords });
		const encrypted = encryptToBase64(payload, ENCRYPTION_KEY_BASE64);
		res.json({ data: encrypted });
	} catch (err: any) {
		console.error(err);
		res.status(500).json({ error: 'Internal Server Error' });
	}
});

async function shutdown() {
	await Promise.allSettled([
		prismaSql.$disconnect(),
		prismaMongo.$disconnect(),
	]);
}

process.on('SIGINT', async () => { await shutdown(); process.exit(0); });
process.on('SIGTERM', async () => { await shutdown(); process.exit(0); });

if (ENCRYPTION_KEY_BASE64) {
	app.listen(PORT, () => {
		console.log(`Server listening on http://localhost:${PORT}`);
	});
}