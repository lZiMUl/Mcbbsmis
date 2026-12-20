# Mcbbsmis Client

Next.js (App Router) configuration panel for the Mcbbsmis server.

## Scripts

Run from the workspace root:

- `npm run dev --workspace apps/client` - start the Next.js development server
- `npm run build --workspace apps/client` - create a production build
- `npm run start --workspace apps/client` - start the production server
- `npm run typecheck --workspace apps/client` - run TypeScript checks
- `npm run lint --workspace apps/client` - run ESLint

## API Proxy

The client calls `/api/*` on its own origin and proxies those requests to the
server API through `next.config.ts` rewrites. The default API origin is
`http://127.0.0.1:5701` (the server's `--configure-panel` web service port).

Set `MCBBSMIS_API_ORIGIN` to override the API origin, and set
`MCBBSMIS_CLIENT_URL` when starting the server to override the URL opened by
`--configure-panel` (defaults to `http://127.0.0.1:3000`).
