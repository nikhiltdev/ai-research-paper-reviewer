# AI Research Paper Reviewer

## Local development

1. Copy `Backend/.env.example` to `Backend/.env` and set valid local service credentials. Do not commit the resulting `.env`.
2. Start the API:

   ```powershell
   cd Backend
   npm ci
   npm run dev
   ```

3. Configure `reviewer/.env.local` with the API base URL:

   ```text
   VITE_API_BASE_URL=http://localhost:3000/api
   ```

4. Start the frontend:

   ```powershell
   cd reviewer
   npm ci
   npm run dev
   ```

The backend health endpoint is `http://localhost:3000/health`. It reports an unavailable database with HTTP 503.

## Deployment

- Deploy `reviewer/dist` as a static frontend after running `npm run build` in `reviewer`.
- Set the frontend build variable `VITE_API_BASE_URL` to the deployed API base URL ending in `/api`. This value is public configuration, not a secret.
- Deploy `Backend` on a supported Node.js runtime and run `npm ci` followed by `npm start`.
- Set all backend variables from `Backend/.env.example` in the hosting provider's secret/configuration manager. Set `NODE_ENV=production`, `PORT`, and `FRONTEND_ORIGINS` to the exact HTTPS frontend origin(s), comma-separated. Do not use wildcard origins. Configure `TRUST_PROXY_HOPS` to match the trusted reverse-proxy chain only; leave it at `0` when the app is directly exposed.
- Use HTTPS for both services. Production auth cookies require `Secure` and `SameSite=None`; the API uses credentialed CORS and checks request origins.
- Ensure MongoDB, ImageKit, Gemini, and Pinecone are reachable from the API host. Configure an ImageKit URL endpoint and an index compatible with the configured embedding model.
- Monitor `/health`; it returns 503 when MongoDB is not connected.

The user schema declares a unique normalized email index. Before applying that index to an existing database, inspect for email duplicates after trimming/lowercasing and resolve them deliberately; the application does not rewrite existing user records automatically.

New uploads are private ImageKit files and are served through short-lived signed URLs after ownership checks. Existing documents created before `fileId`/`filePath` were stored need a reviewed storage migration: their old ImageKit URLs may remain publicly accessible, and deletion is blocked until a storage identifier is available. Do not bulk-change or delete existing assets without backing them up and approving the migration.

## Checks

From `Backend`, run `npm test`. From `reviewer`, run `npm run lint` and `npm run build`. External service behavior still requires verification in a staging environment with non-production credentials and data.
