# BrightBeans Backend Assignment (Full Flow: JSON → Prisma SQL+Mongo → Encrypted API → Frontend Decrypt)

## Stack
- Backend: Node.js + Express
- ORM/ODM: Prisma (SQLite for SQL, MongoDB for NoSQL)
- Frontend: React (Vite)
- Transport security: RSA-OAEP key exchange + AES-256-GCM payload encryption

## How it works (high level)
1. Server generates an ephemeral RSA key pair in-memory.
2. Frontend fetches the RSA public key, creates a random 256-bit AES key, encrypts it with RSA-OAEP, and opens a session (`/api/session`).
3. Server stores the AES key in-memory mapped to a `sessionId` (with expiry) and returns that `sessionId`.
4. Frontend requests data (`/api/records`) with `x-session-id`. Server fetches from Prisma (SQL or Mongo), then encrypts the response JSON using AES-GCM for that session and returns `{ iv, ciphertext }`.
5. Frontend decrypts with Web Crypto and renders readable data. Network tab only shows encrypted data, not plaintext.

## Setup
1. Install dependencies
```bash
npm install
```
2. Environment
```bash
cp .env.example .env
```
- Ensure `DATABASE_URL_MONGODB` points to a local MongoDB (e.g. `mongodb://localhost:27017/brightbeans`).
- SQLite file will be created at `prisma/sql/dev.db`.

3. Generate Prisma clients and push schemas
```bash
npm run prisma:generate
npm run prisma:push
```

4. Seed data from provided JSON
- Replace `server/data/sample.json` with the given JSON file or set `DATA_FILE` in `.env` to its path.
```bash
npm run seed
```

5. Run backend and frontend together
```bash
npm run dev
```
- Frontend at `http://localhost:5173` (Vite default)
- Backend at `http://localhost:4000`, proxied under `/api` from Vite dev server

## Switching database
- Use `/api/records?db=sql` (default) or `/api/records?db=mongo`

## Security approach
- RSA-2048 public key served at `/api/public-key`.
- Frontend generates a random 32-byte AES key and sends it encrypted with RSA-OAEP-SHA256 to `/api/session`.
- Server stores AES key in-memory for 10 minutes, keyed by `sessionId`.
- Data responses are encrypted with AES-256-GCM using a fresh 12-byte IV per response. Auth tag appended to ciphertext.
- Frontend decrypts via Web Crypto, never sending AES key over the network in plaintext. Network tab shows only base64 `iv` and `ciphertext`.

## Repo layout
- `server/` Express app, crypto utilities, seed scripts
- `prisma/sql/` Prisma schema for SQLite (SQL)
- `prisma/mongo/` Prisma schema for MongoDB (NoSQL)
- `src/` React app; `components/SecureDataViewer.jsx` shows decrypt flow

## Notes
- This demo generates Prisma clients to custom outputs: `@prisma/client-sql` and `@prisma/client-mongo` so the two datasources can be used side by side.
- Sessions are in-memory for simplicity. Production would use Redis or database-backed sessions and rotate RSA keys.
