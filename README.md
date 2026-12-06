# BrightMinds web app

React + Ant Design + TanStack Query + Zustand. Full documentation (features, demo accounts, roles) is in [`../backend/README.md`](../backend/README.md).

```bash
npm install
cp .env.example .env    # web API key, auth domain, project ID
npm run dev             # http://localhost:5173, sends /api to the API on :4000
```

The API must be running too (`npm run dev` in `../backend`). The shared request/response types are imported from `../backend/shared` (`@brightminds/shared`), so keep both folders side by side.

Other commands: `npm run typecheck` · `npm run test` · `npm run build`.
