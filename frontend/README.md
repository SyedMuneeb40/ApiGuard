# ApiGuard frontend

The frontend is a Next.js app that keeps the existing ApiGuard visual theme and
uses a same-origin `/api` proxy. Run the frontend and API together from the
repository root:

1. Install backend dependencies with `npm ci`.
2. Install frontend dependencies with `npm ci --prefix frontend`.
3. Copy the root `.env.example` to `.env` and configure the required services.
   Set `FRONTEND_URL` to the browser-visible frontend origin and `BACKEND_URL`
   to the API origin.
4. Run `node server.js` (or `npm start`), then open the frontend URL printed by
   the server. The defaults are `http://localhost:3000` for the frontend and
   `http://localhost:3030` for the API.

`PORT` configures the API, `FRONTEND_PORT` configures Next.js, and
`FRONTEND_HOST` controls the frontend bind address. `BACKEND_URL` is used only
by the server-side Next.js rewrite; do not expose API credentials through
`NEXT_PUBLIC_*` variables. The frontend's `.env.example` lists its optional
site metadata and demo-mode settings.

For a frontend-only development session, install the frontend dependencies,
set `BACKEND_URL` in the shell or `frontend/.env.local`, and run
`npm run dev --prefix frontend`. Production requires a frontend build first.
Set `BACKEND_URL` to the same API origin used at runtime before running
`npm run build --prefix frontend`, then set `NODE_ENV=production` and start
the root server.

Marketing pages are server-rendered. The dashboard behavior is in
`public/dashboard.js`; its API requests use the same-origin proxy and include
the session cookie. Reduced-motion preferences are supported.

## SEO after launch

- Use your own HTTPS domain and set `NEXT_PUBLIC_SITE_URL` before the build.
- Verify the domain in Google Search Console and submit `/sitemap.xml`.
- Publish useful API-monitoring guides and link to them from the site.
