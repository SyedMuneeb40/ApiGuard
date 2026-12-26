import ApiError from "./apiError.js";
import documentQueue from "../queue/documentQueue.js";

export async function removePendingDocumentJob(documentId) {
  const job = await documentQueue.getJob(documentId.toString());
  if (!job) return;

  if ((await job.getState()) === "active") {
    throw new ApiError(409, "Document is currently being processed.");
  }

  await job.remove();
}
