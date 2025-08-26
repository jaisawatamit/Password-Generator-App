# BrightBeans Backend Assignment

Node.js + TypeScript app using Prisma with PostgreSQL and MongoDB, exposing encrypted API responses and a simple frontend that decrypts in-browser.

## Tech
- Node.js, TypeScript, Express
- Prisma ORM/ODM
- PostgreSQL (SQL) and MongoDB (NoSQL)
- AES-256-GCM encryption for transport-level obfuscation

## Prerequisites
- Node 18+
- PostgreSQL and MongoDB running locally (or adjust `.env`)
- Alternatively, use Docker services specified in `docker-compose.yml` (if available in your environment)

## Setup
1. Copy environment variables and generate a key (already automated once):
```bash
cp app/.env.example app/.env
# ENCRYPTION_KEY_BASE64 is set at first run by the automation in these instructions
```
2. Ensure databases are available and connection URLs are correct in `app/.env`:
```
POSTGRES_URL=postgresql://postgres:postgres@localhost:5432/brightbeans?schema=public
MONGODB_URL=mongodb://root:example@localhost:27017/brightbeans?authSource=admin
```
3. Install dependencies:
```bash
cd app
npm install
```
4. Generate Prisma clients and push schemas:
```bash
npm run prisma:generate
npm run db:push
```
5. Provide your data file. Replace `app/data/source.json` with the provided JSON.

6. Seed both databases from the JSON file:
```bash
npm run seed
```

## Run
- Dev mode:
```bash
npm run dev
```
Open `http://localhost:4000` and use the Load button to view decrypted data.

- Prod build:
```bash
npm run build
npm start
```

## API
- `GET /api/records/sql` → Encrypted array from Postgres
- `GET /api/records/nosql` → Encrypted array from MongoDB
- `GET /api/records` → Encrypted object `{ sql, nosql }`
- `GET /api/health` → Health check
- `GET /api/meta/key` → Returns `{ keyBase64 }` for decrypting on the client side

All data responses include `{ payload: { ivB64, ctB64, alg, tagLength } }`. The ciphertext includes the GCM tag appended.

## Encryption Approach
- Backend uses AES-256-GCM with a 12-byte IV per response and a 32-byte key `ENCRYPTION_KEY_BASE64` shared to the browser via `/api/meta/key`.
- The ciphertext and tag are base64 encoded and sent as `ctB64`.
- The frontend imports the key via WebCrypto and decrypts the payload strictly in the browser before rendering.

Note: This is transport obfuscation to meet assignment requirements (prevent raw data visibility in network tab). For true end-to-end secrecy, keys should not be shared over the same channel and better key management would be necessary.

## Assumptions / Decisions
- `Record` model stores the original object in a JSON column/field for flexibility.
- No complex schema inference; the JSON is treated as opaque payload.
- Seeding wipes previous records for deterministic runs.

## Troubleshooting
- If Docker isn't available, install Postgres and Mongo locally and adjust URLs.
- If Prisma complains about connection, verify DB credentials and network.
- If the frontend cannot decrypt, ensure `/api/meta/key` returns the same base64 key as used by the server and that it is 32 bytes when base64-decoded.
