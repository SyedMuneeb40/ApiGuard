import express from "express";

import {
  getprojects,
  getProjectById,
  createNewProject,
  updateExistingProject,
  deleteExistingProject,
  projectPausedStatus,
  testProjectAuthentication,
} from "../controller/projectController.js";
import authenticated from "../middleware/authentication.js";
import { projectAuthRateLimiter } from "../middleware/rateLimiters.js";

const projectRouter = express.Router();

projectRouter.use(authenticated);

projectRouter.get("/", getprojects); //tested
projectRouter.get("/:projectId", getProjectById); //tested
projectRouter.post("/", createNewProject); //tested
projectRouter.put("/:projectId", updateExistingProject); //tested
projectRouter.delete("/:projectId", deleteExistingProject); //tested
projectRouter.patch("/:projectId", projectPausedStatus); //tested
projectRouter.post(
  "/:projectId/test-auth",
  projectAuthRateLimiter,
  testProjectAuthentication,
); //tested

export default projectRouter;
