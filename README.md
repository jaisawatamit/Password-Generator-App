# BrightBeans Backend Developer Assignment

This project demonstrates:
- Ingesting a provided JSON file
- Storing it in both SQL (SQLite) and NoSQL (MongoDB) using Prisma
- Serving an encrypted API response
- A React frontend that decrypts and displays the data

## Tech stack
- Node.js + TypeScript
- Express
- Prisma (SQLite + MongoDB)
- React + Vite
- AES-256-GCM for transport encryption (custom layer)

## Setup
1. Install deps
```
npm install
```

2. Generate an encryption key
```
npx tsx server/scripts/gen-key.ts
```
Copy the printed base64 into both `.env` as `ENCRYPTION_KEY_BASE64` and as `VITE_ENCRYPTION_KEY_BASE64`.

3. Environment
Create `.env` from `.env.example` and set:
```
DATABASE_URL_SQL="file:./dev.db"
DATABASE_URL_MONGO="mongodb://localhost:27017/brightbeans"
ENCRYPTION_KEY_BASE64="<paste key>"
VITE_ENCRYPTION_KEY_BASE64="<paste key>"
PORT=4000
```

4. Databases
- SQLite requires no service
- Start MongoDB (optional if you only want SQLite):
```
docker compose up -d mongodb
```

5. Prisma generate + push
```
npm run prisma:generate
npm run prisma:push
```

6. Ingest JSON data
Place your provided JSON file somewhere, or use the sample:
```
# Uses server/data/sample.json by default
npm run ingest

# Or specify your JSON file path (must be an array of objects)
npm run ingest -- /absolute/path/to/your-data.json
```

7. Run server and frontend
In two terminals:
```
# Terminal A: API server
npm run server:dev

# Terminal B: Vite frontend
npm run dev
```
Open `http://localhost:5173` for frontend. The frontend fetches `http://localhost:4000/api/records`.

## Encryption approach
- Server: AES-256-GCM via Node crypto.
  - Response body: `{ data: "<iv>.<ciphertext>.<tag>" }`, each segment base64.
- Frontend: Web Crypto API decrypts the combined ciphertext+tag with the same 32-byte key.
- This obfuscates data in the Network tab and protects against passive inspection. Use HTTPS and real auth in production.

## Notes and assumptions
- SQLite model stores JSON as string for portability; Mongo stores as JSON.
- The API reads strictly from databases via Prisma, not from file.
- If MongoDB is unavailable, the app still works with SQLite; errors are logged.

## Scripts
- `npm run server:dev` start server
- `npm run ingest` import data into both DBs
- `npm run prisma:generate` generate Prisma clients
- `npm run prisma:push` apply schema changes to DBs
- `npm run dev` start frontend
