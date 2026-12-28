export const siteUrl = (
  process.env.NEXT_PUBLIC_FRONTEND_URL ||
  process.env.FRONTEND_URL ||
  "http://localhost:3000"
).replace(/\/$/, "");
