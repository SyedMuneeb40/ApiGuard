import { Queue } from "bullmq";
import { redis } from "../config/redisConfig.js";

const monitorQueue = new Queue("monitorQueue", {
  connection: redis,
});

export default monitorQueue;
