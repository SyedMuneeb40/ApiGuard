import mongoose from "mongoose";
import Document from "../collection/document.js";
import Project from "../collection/project.js";
import ApiError from "../utils/apiError.js";
import {
  uploadToR2,
  getFileFromR2,
  deleteFileFromR2,
} from "./cloudflareService.js";

async function validateData(data) {
  if (!data || data === undefined || data === null) {
    throw new Error("Data is required");
  }
}

async function verifyProjectUser({ projectId, userId }) {
  // Implementation for verifying project user
  projectId = await validateObjectId(projectId);
  userId = await validateObjectId(userId);

  const project = await Project.findById(projectId);
  if (!project) {
    throw new Error("Project not found");
  }
  if (project.userId.toString() !== userId.toString()) {
    throw new Error("Unauthorised access to this project");
  }
  return project;
}

async function validateObjectId(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid ObjectId");
  }
  return new mongoose.Types.ObjectId(id);
}

export const createDocument = async ({
  files,
  userId,
  projectId,
  monitorId = "",
  ...data
}) => {
  await validateData(data);
  const validatedUserId = await validateObjectId(userId);
  const validatedProjectId = await validateObjectId(projectId);

  const project = await verifyProjectUser({
    projectId: validatedProjectId,
    userId: validatedUserId,
  });

  if (!files || files.length === 0) {
    throw new Error("No files provided, Please upload at least one file.");
  }

  for (const file of files) {
    const uploadedFile = await uploadToR2(file);
    // Do something with the uploaded file, e.g., save it to the database
    const documentData = {
      userId: validatedUserId,
      projectId: validatedProjectId,
      cloudflareFileKey: uploadedFile.key,
      fileName: uploadedFile.originalName,
      fileType: uploadedFile.originalName.split(".").pop().toLowerCase(),
      fileSize: uploadedFile.size,
    };
    if (monitorId !== "") {
      documentData.monitorId = await validateObjectId(monitorId);
    }
    await Document.create(documentData);
  }
  return { message: "Files uploaded successfully" };
};

export const getDocuments = async ({ userId, projectId, monitorId = "" }) => {
  await validateData(userId);
  await validateData(projectId);
  const validatedUserId = await validateObjectId(userId);
  const validatedProjectId = await validateObjectId(projectId);

  await verifyProjectUser({
    projectId: validatedProjectId,
    userId: validatedUserId,
  });

  let documents;
  let DocumentsUrls = [];

  if (monitorId !== "") {
    const validatedMonitorId = await validateObjectId(monitorId);
    documents = await Document.find({
      projectId: validatedProjectId,
      monitorId: validatedMonitorId,
    });
  } else {
    documents = await Document.find({ projectId: validatedProjectId });
  }
  if (!documents || documents.length === 0) {
    throw new Error(
      monitorId !== ""
        ? "No documents found for this monitor"
        : "No documents found for this project",
    );
  }

  for (const document of documents) {
    if (!document.cloudflareFileKey || document.cloudflareFileKey === "") {
      throw new ApiError(
        400,
        "Document does not have a valid Cloudflare file key",
      );
    }
    const url = await getFileFromR2(document.cloudflareFileKey);
    DocumentsUrls.push(url);
  }
  return DocumentsUrls;
};

export const deleteDocument = async ({
  userId,
  projectId,
  documentId,
  monitorId = "",
}) => {
  await validateData(userId);
  await validateData(projectId);
  await validateData(documentId);
  const validatedUserId = await validateObjectId(userId);
  const validatedProjectId = await validateObjectId(projectId);
  const validatedDocumentId = await validateObjectId(documentId);

  await verifyProjectUser({
    projectId: validatedProjectId,
    userId: validatedUserId,
  });
  if (monitorId !== "") {
    const validatedMonitorId = await validateObjectId(monitorId);
    const document = await Document.findOne({
      _id: validatedDocumentId,
      projectId: validatedProjectId,
      monitorId: validatedMonitorId,
    });
    if (!document) {
      throw new ApiError(404, "Document not found for this monitor");
    }
    await deleteFileFromR2(document.cloudflareFileKey);
    await Document.deleteOne({
      _id: validatedDocumentId,
      projectId: validatedProjectId,
      monitorId: validatedMonitorId,
    });
    return { message: "Document deleted successfully for this monitor" };
  }

  const documents = await Document.find({
    _id: validatedDocumentId,
    projectId: validatedProjectId,
  });
  if (!documents || documents.length === 0) {
    throw new ApiError(404, "Document not found for this project");
  }
  for (const document of documents) {
    await deleteFileFromR2(document.cloudflareFileKey);
  }
  await Document.deleteMany({
    _id: validatedDocumentId,
    projectId: validatedProjectId,
  });
  return { message: "All documents deleted successfully for this project" };
};
