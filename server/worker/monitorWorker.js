import { Worker } from "bullmq";
import MonitorModel from "../collection/monitor.js";
import { checkMonitor } from "../service/monitorService.js";
import { redis } from "../config/redisConfig.js";

const monitorWorker = new Worker(
  "monitorQueue",
  async (job) => {
    const { monitorId } = job.data;
    const monitor = await MonitorModel.findById(monitorId);
    if (!monitor) {
      throw new Error(`Monitor ${monitorId} not found.`);
    }

    if (monitor.isPaused) {
      monitor.state = "paused";
      await monitor.save();
      return `Monitor ${monitorId} is paused.`;
    }

    return checkMonitor({
      monitorId: monitor._id.toString(),
      userId: monitor.userId.toString(),
    });
  },
  { connection: redis },
);

monitorWorker.on("completed", (job) => {
  console.log(`Monitor check job ${job.id} completed.`);
});

monitorWorker.on("failed", (job, error) => {
  console.error(`Monitor check job ${job?.id} failed: ${error.message}`);
});

export default monitorWorker;
