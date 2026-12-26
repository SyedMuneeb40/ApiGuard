import {
  createDocument,
  getDocuments,
  getDocumentStatus,
  deleteDocument,
} from "../service/documentService.js";
import Document from "../collection/document.js";
import asyncHandler from "../utils/asyncHandler.js";
import documentQueue from "../queue/documentQueue.js";

export const createDocumentController = asyncHandler(async (req, res) => {
  const userId = req.session.userId;
  const projectId = req.params.projectId;
  const monitorId = req.query.monitorId || "";
  const data = req.body;

  const documents = await createDocument({
    files: req.files,
    userId: userId,
    projectId,
    monitorId,
    ...data,
  });
  for (const document of documents) {
    try {
      await documentQueue.add(
        "processDocument",
        { documentId: document._id.toString() },
        {
          jobId: document._id.toString(),
          attempts: 3,
          backoff: { type: "exponential", delay: 5000 },
          removeOnComplete: true,
          removeOnFail: 50,
        },
      );
    } catch (error) {
      await Document.findByIdAndUpdate(document._id, {
        status: "failed",
        errorMessage: `Failed to enqueue document: ${error.message}`,
      });
      throw error;
    }
  }
  res.status(201).json({
    status: "success",
    message: "Document(s) created successfully",
    data: documents,
  });
});

export const getDocumentsController = asyncHandler(async (req, res) => {
  const userId = req.session.userId;
  const projectId = req.params.projectId;
  const monitorId = req.query.monitorId || "";

  const result = await getDocuments({
    userId,
    projectId,
    monitorId,
  });

  res.status(200).json({
    status: "success",
    message: "Documents retrieved successfully",
    data: result,
  });
});

export const getDocumentStatusController = asyncHandler(async (req, res) => {
  const result = await getDocumentStatus({
    userId: req.session.userId,
    projectId: req.params.projectId,
    documentId: req.params.documentId,
  });

  res.status(200).json({
    status: "success",
    message: "Document status retrieved successfully",
    data: result,
  });
});

export const deleteDocumentController = asyncHandler(async (req, res) => {
  const userId = req.session.userId;
  const projectId = req.params.projectId;
  const documentId = req.params.documentId;
  const monitorId = req.query.monitorId || "";

  const result = await deleteDocument({
    userId,
    projectId,
    documentId,
    monitorId,
  });
  res.status(200).json({
    status: "success",
    message: "Document(s) deleted successfully",
    data: result,
  });
});
