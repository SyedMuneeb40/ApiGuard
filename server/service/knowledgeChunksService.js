import fs from "fs/promises";
import os from "os";
import path from "path";
import { randomUUID } from "node:crypto";
import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";
import ApiError from "../utils/apiError.js";

import { createEmbedding } from "./embeddingService.js";
import knowledgeChunkModel from "../collection/knowledgeChunk.js";
import documentModel from "../collection/document.js";

function splitText(text, chunkSize = 1000, chunkOverlap = 200) {
  const chunks = [];
  let start = 0;

  while (start < text.length) {
    let end = Math.min(start + chunkSize, text.length);
    if (end < text.length) {
      const lineBreak = text.lastIndexOf("\n", end);
      const wordBreak = text.lastIndexOf(" ", end);
      const boundary = Math.max(lineBreak, wordBreak);
      if (boundary > start + chunkSize / 2) end = boundary;
    }

    const pageContent = text.slice(start, end).trim();
    if (pageContent) {
      chunks.push({
        pageContent,
        metadata: {},
      });
    }

    if (end === text.length) break;
    start = Math.max(start + 1, end - chunkOverlap);
    while (start < end && /\s/.test(text[start])) start += 1;
  }

  return chunks;
}

export async function createChunksFromTempFile({ tempFilePath }) {
  const ext = path.extname(tempFilePath).toLowerCase();
  if (![".pdf", ".docx", ".txt", ".md"].includes(ext)) {
    throw new ApiError(
      400,
      "Unsupported file type. Only PDF, DOCX, TXT, and MD are allowed.",
    );
  }

  const fileBuffer = await fs.readFile(tempFilePath);
  let text;

  if (ext === ".pdf") {
    const parser = new PDFParse({ data: new Uint8Array(fileBuffer) });
    try {
      const result = await parser.getText();
      text = result.text;
    } finally {
      await parser.destroy();
    }
  } else if (ext === ".docx") {
    const result = await mammoth.extractRawText({ buffer: fileBuffer });
    text = result.value;
  } else if (ext === ".txt" || ext === ".md") {
    text = fileBuffer.toString("utf8");
  }

  return splitText(text);
}

export async function processBufferToVector({ buffer, key, documentId }) {
  if (
    !key ||
    !documentId ||
    !Buffer.isBuffer(buffer) ||
    buffer.length === 0
  ) {
    throw new ApiError(
      400,
      "Missing required parameters or document not found.",
    );
  }

  const document = await documentModel.findById(documentId);
  if (!document || document.cloudflareFileKey !== key) {
    throw new ApiError(
      404,
      "Document not found or Cloudflare file key does not match.",
    );
  }

  const tempFilePath = path.join(
    os.tmpdir(),
    `${randomUUID()}-${path.basename(key)}`,
  );

  try {
    document.status = "processing";
    document.errorMessage = undefined;
    await document.save();
    await knowledgeChunkModel.deleteMany({ documentId: document._id });
    await fs.writeFile(tempFilePath, buffer);
    const chunks = await createChunksFromTempFile({ tempFilePath });
    if (chunks.length === 0) {
      throw new ApiError(400, "The document contains no extractable text.");
    }

    const knowledgeChunks = [];
    for (const chunk of chunks) {
      const embeddings = await createEmbedding(chunk.pageContent);
      knowledgeChunks.push({
        documentId: document._id,
        projectId: document.projectId,
        monitorId: document.monitorId,
        embeddings,
        source: key,
        text: chunk.pageContent,
      });
    }
    await knowledgeChunkModel.insertMany(knowledgeChunks);
    document.status = "ready";
    await document.save();
  } catch (err) {
    await knowledgeChunkModel.deleteMany({ documentId: document._id });
    document.status = "failed";
    document.errorMessage = err.message;
    await document.save();
    console.error("Error processing file to vector:", err);
    throw err instanceof ApiError
      ? err
      : new ApiError(500, "Error processing file to vector: " + err.message);
  } finally {
    try {
      await fs.unlink(tempFilePath);
    } catch (err) {
      if (err.code !== "ENOENT") throw err;
    }
  }
}
