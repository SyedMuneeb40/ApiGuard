# ApiGuard web (SMA Studios)
1. `npm install`
2. Copy `.env.example` to `.env.local`; set BACKEND_URL to your backend's real port.
3. `npm run dev`, open http://localhost:3000

Backend: set `FRONTEND_URL` to this site's origin. In production behind this proxy, add `app.set('trust proxy', 1)` so secure cookies work.
Set env values before `npm run build`.

Note: marketing pages are server rendered. The dashboard logic is plain JavaScript in `public/dashboard.js`, not React components.

## SEO after launch
- Use your own domain with HTTPS and set NEXT_PUBLIC_SITE_URL.
- Verify it in Google Search Console and submit /sitemap.xml.
- Publish helpful guides (e.g. how to monitor a REST API) and link to them.
- Earn links: portfolio, GitHub, Product Hunt, developer communities.
