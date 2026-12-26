import { rateLimit } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import { redis } from "../config/redisConfig.js";

function createRateLimiter({ name, windowMs, limit, message, ...options }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    store: new RedisStore({
      prefix: `apiguard:rate-limit:${name}:`,
      sendCommand: (command, ...args) => redis.call(command, ...args),
    }),
    handler: (_req, res) => {
      res.status(429).json({ success: false, message });
    },
    ...options,
  });
}

export const apiRateLimiter = createRateLimiter({
  name: "api",
  windowMs: 15 * 60 * 1000,
  limit: 300,
  message: "Too many API requests. Please try again later.",
});

export const loginRateLimiter = createRateLimiter({
  name: "login",
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  message: "Too many failed login attempts. Please try again in 15 minutes.",
});

export const registrationRateLimiter = createRateLimiter({
  name: "registration",
  windowMs: 60 * 60 * 1000,
  limit: 10,
  message: "Too many registration attempts. Please try again in an hour.",
});

export const passwordChangeRateLimiter = createRateLimiter({
  name: "password-change",
  windowMs: 15 * 60 * 1000,
  limit: 5,
  message: "Too many password change attempts. Please try again later.",
});

export const projectAuthRateLimiter = createRateLimiter({
  name: "project-auth",
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: "Too many project authentication tests. Please try again later.",
});

export const monitorCheckRateLimiter = createRateLimiter({
  name: "monitor-check",
  windowMs: 60 * 1000,
  limit: 30,
  message: "Too many manual monitor checks. Please try again in a minute.",
});

export const documentUploadRateLimiter = createRateLimiter({
  name: "document-upload",
  windowMs: 60 * 60 * 1000,
  limit: 10,
  message: "Too many document uploads. Please try again in an hour.",
});
