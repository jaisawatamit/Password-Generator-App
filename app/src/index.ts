import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { prismaPg, prismaMongo } from './prisma/clients';
import { encryptObject } from './utils/crypto';

const app = express();
app.use(cors());
app.use(express.json());

const port = Number(process.env.PORT || 4000);

// Serve static assets
const publicDir = path.join(__dirname, 'public');
app.use(express.static(publicDir));

function parsePagination(query: any) {
	const page = Math.max(1, Number(query.page || 1));
	const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
	const skip = (page - 1) * limit;
	return { page, limit, skip };
}

app.get('/api/health', (_req, res) => {
	res.json({ ok: true });
});

app.get('/api/meta/key', (_req, res) => {
	const key = process.env.ENCRYPTION_KEY_BASE64 || '';
	res.json({ keyBase64: key });
});

app.get('/api/records/sql', async (req, res) => {
	try {
		const { limit, skip } = parsePagination(req.query);
		const records = await prismaPg.record.findMany({
			orderBy: { createdAt: 'desc' },
			skip,
			take: limit,
		});
		res.json({ payload: encryptObject(records) });
	} catch (err: any) {
		res.status(500).json({ error: err.message || 'Server error' });
	}
});

app.get('/api/records/nosql', async (req, res) => {
	try {
		const { limit, skip } = parsePagination(req.query);
		const records = await prismaMongo.record.findMany({
			orderBy: { createdAt: 'desc' },
			skip,
			take: limit,
		});
		res.json({ payload: encryptObject(records) });
	} catch (err: any) {
		res.status(500).json({ error: err.message || 'Server error' });
	}
});

app.get('/api/records', async (req, res) => {
	try {
		const { limit, skip } = parsePagination(req.query);
		const [sql, nosql] = await Promise.all([
			prismaPg.record.findMany({ orderBy: { createdAt: 'desc' }, skip, take: limit }),
			prismaMongo.record.findMany({ orderBy: { createdAt: 'desc' }, skip, take: limit }),
		]);
		res.json({ payload: encryptObject({ sql, nosql }) });
	} catch (err: any) {
		res.status(500).json({ error: err.message || 'Server error' });
	}
});

// Serve index.html for root
app.get('/', (_req, res) => {
	res.sendFile(path.join(publicDir, 'index.html'));
});

app.listen(port, () => {
	console.log(`Server listening on http://localhost:${port}`);
});