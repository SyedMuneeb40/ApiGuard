import { Worker } from "bullmq";
import Document from "../collection/document.js";
import { getFileStreamFromR2 } from "../service/cloudflareService.js";
import streamToBuffer from "../utils/streamToBuffer.js";
import { redis } from "../config/redisConfig.js";
import { processBufferToVector } from "../service/knowledgeChunksService.js";

const documentWorker = new Worker(
  "documentQueue",
  async (job) => {
    const { documentId } = job.data;
    const document = await Document.findById(documentId);
    if (!document || !document.cloudflareFileKey) {
      throw new Error("Document not found or missing Cloudflare file key.");
    }

    try {
      const fileResponse = await getFileStreamFromR2(document.cloudflareFileKey);
      const fileBuffer = await streamToBuffer(fileResponse);
      await processBufferToVector({
        buffer: fileBuffer,
        key: document.cloudflareFileKey,
        documentId: document._id,
      });
    } catch (error) {
      document.status = "failed";
      document.errorMessage = error.message;
      await document.save();
      throw error;
    }

    console.log(`Processed document with ID: ${documentId}`);
    return `Document with ID: ${documentId} processed successfully.`;
  },
  {
    connection: redis,
  },
);

documentWorker.on("completed", (job) => {
  console.log(`Job with ID ${job.id} has been completed.`);
});

documentWorker.on("failed", (job, err) => {
  console.error(`Job with ID ${job.id} has failed with error: ${err.message}`);
});

export default documentWorker;
