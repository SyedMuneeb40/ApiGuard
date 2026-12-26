import express from "express";
import {
  createDocumentController,
  deleteDocumentController,
  getDocumentStatusController,
  getDocumentsController,
} from "../controller/documentController.js";

import upload from "../middleware/upload.js";
import authenticated from "../middleware/authentication.js";

const DocumentRouter = express.Router();

DocumentRouter.use(authenticated);

DocumentRouter.post(
  "/:projectId",
  upload.array("files", 5),
  createDocumentController,
); // tested
DocumentRouter.get(
  "/:projectId/:documentId/status",
  getDocumentStatusController,
);
DocumentRouter.delete("/:projectId/:documentId", deleteDocumentController); // tested
DocumentRouter.get("/:projectId/documents", getDocumentsController); // tested

export default DocumentRouter;
