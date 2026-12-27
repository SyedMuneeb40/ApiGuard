import path from "node:path";
import { fileURLToPath } from "node:url";

const backend = (process.env.BACKEND_URL || "http://127.0.0.1:3030").replace(
  /\/+$/,
  "",
);
const frontendRoot = path.dirname(fileURLToPath(import.meta.url));

export default {
  poweredByHeader: false,
  outputFileTracingRoot: frontendRoot,
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backend}/api/:path*`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};
