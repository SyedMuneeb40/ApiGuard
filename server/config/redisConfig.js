import IORedis from "ioredis";

export const redis = new IORedis(process.env.REDIS_URL, {
  maxRetriesPerRequest: null, // Disable max retries per request
});

redis.on("connect", () => {
  console.log("Connected to Redis");
});

redis.on("error", (err) => {
  console.error("Redis error:", err);
});

console.log("Ping response:", await redis.ping());
