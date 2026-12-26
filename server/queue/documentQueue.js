import { Queue } from "bullmq";
import { redis } from "../config/redisConfig.js";

const documentQueue = new Queue("documentQueue", {
  connection: redis,
});

export default documentQueue;
