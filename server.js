import "./server/config/envConfig.js";

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { dbConnect } from "./server/config/dbConfig.js";
import mongoose from "mongoose";

const PORT = Number(process.env.PORT || 3030);
const frontendUrl = new URL(process.env.FRONTEND_URL || "http://localhost:3000");
const FRONTEND_PORT = Number(
  process.env.FRONTEND_PORT || frontendUrl.port || 3000,
);
const FRONTEND_HOST = process.env.FRONTEND_HOST || "0.0.0.0";
const FRONTEND_URL = frontendUrl.origin;
const backendUrl = new URL(
  process.env.BACKEND_URL || `http://127.0.0.1:${PORT}`,
);
const BACKEND_URL = backendUrl.href.replace(/\/+$/, "");
const root = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.join(root, "frontend");
const nextCli = path.join(
  frontendRoot,
  "node_modules",
  "next",
  "dist",
  "bin",
  "next",
);

if (
  !Number.isInteger(PORT) ||
  PORT < 1 ||
  PORT > 65535 ||
  !Number.isInteger(FRONTEND_PORT) ||
  FRONTEND_PORT < 1 ||
  FRONTEND_PORT > 65535 ||
  PORT === FRONTEND_PORT
) {
  throw new Error(
    "PORT and FRONTEND_PORT must be distinct ports from 1 to 65535.",
  );
}

if (
  !["http:", "https:"].includes(frontendUrl.protocol) ||
  frontendUrl.username ||
  frontendUrl.password ||
  !["http:", "https:"].includes(backendUrl.protocol) ||
  backendUrl.username ||
  backendUrl.password ||
  backendUrl.search ||
  backendUrl.hash
) {
  throw new Error(
    "FRONTEND_URL and BACKEND_URL must be valid HTTP(S) URLs without credentials.",
  );
}

if (!existsSync(nextCli)) {
  throw new Error(
    "Frontend dependencies are missing. Run `npm ci --prefix frontend` before starting ApiGuard.",
  );
}

process.env.FRONTEND_URL = FRONTEND_URL;
process.env.BACKEND_URL = BACKEND_URL;
await dbConnect();
const { redis } = await import("./server/config/redisConfig.js");

const [{ default: monitorWorker }, { default: documentWorker }] =
  await Promise.all([
    import("./server/worker/monitorWorker.js"),
    import("./server/worker/documentWorker.js"),
  ]);
const [{ default: monitorQueue }, { default: documentQueue }] =
  await Promise.all([
    import("./server/queue/monitorQueue.js"),
    import("./server/queue/documentQueue.js"),
  ]);

const { default: app } = await import("./app.js");
const apiServer = app.listen(PORT, () => {
  console.log(`ApiGuard API is running on port ${PORT}`);
});

const frontend = spawn(
  process.execPath,
  [
    nextCli,
    process.env.NODE_ENV === "production" ? "start" : "dev",
    "--hostname",
    FRONTEND_HOST,
    "--port",
    String(FRONTEND_PORT),
  ],
  {
    cwd: frontendRoot,
    env: {
      ...process.env,
      BACKEND_URL,
      PORT: String(FRONTEND_PORT),
    },
    stdio: "inherit",
  },
);

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Shutting down ApiGuard (${signal}).`);
  const frontendExit = new Promise((resolve) => {
    if (frontend.exitCode !== null || frontend.signalCode !== null) {
      resolve();
    } else {
      frontend.once("close", resolve);
    }
  });
  frontend.kill("SIGTERM");
  try {
    await Promise.all([
      frontendExit,
      new Promise((resolve) => {
        if (apiServer.listening) apiServer.close(resolve);
        else resolve();
      }),
    ]);
    await Promise.all([
      monitorWorker.close(),
      documentWorker.close(),
      monitorQueue.close(),
      documentQueue.close(),
    ]);
    await redis.quit();
    await mongoose.disconnect();
  } catch (error) {
    console.error("Error while shutting down ApiGuard:", error);
    process.exitCode = 1;
  }
}

frontend.on("error", (error) => {
  console.error("Could not start the frontend server:", error);
  shutdown("SIGTERM");
});

frontend.on("exit", (code, signal) => {
  if (!shuttingDown) {
    console.error(
      `Frontend server exited unexpectedly (code ${code ?? "none"}, signal ${signal ?? "none"}).`,
    );
    shutdown("SIGTERM");
    process.exitCode = code || 1;
  }
});

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
