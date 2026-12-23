import {
  createDocument,
  getDocuments,
  deleteDocument,
} from "../service/documentService.js";
import asyncHandler from "../utils/asyncHandler.js";

export const createDocumentController = asyncHandler(async (req, res) => {
  const userId = req.session.userId;
  const projectId = req.params.projectId;
  const monitorId = req.query.monitorId || "";
  const { files, ...data } = req.body;

  const result = await createDocument({
    files: req.files,
    userId: userId,
    projectId,
    monitorId,
    ...data,
  });
  res.status(201).json({
    status: "success",
    message: "Document(s) created successfully",
    data: result,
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
