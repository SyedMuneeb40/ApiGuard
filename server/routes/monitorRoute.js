import express from "express";
import {
  createNewMonitor,
  deleteExistingMonitor,
  getChecksForMonitor,
  getMonitor,
  getMonitors,
  pauseExistingMonitor,
  runMonitorCheck,
  updateExistingMonitor,
} from "../controller/monitorController.js";
import authenticated from "../middleware/authentication.js";
import ApiError from "../utils/apiError.js";
import { monitorCheckRateLimiter } from "../middleware/rateLimiters.js";

const monitorRouter = express.Router();

monitorRouter.use(authenticated);

function projectIdFromPath(req, res, next) {
  const { projectId } = req.params;

  Object.defineProperty(req, "query", {
    configurable: true,
    value: { ...req.query, projectId },
  });

  if (
    req.method === "POST" &&
    req.body &&
    typeof req.body === "object" &&
    !Array.isArray(req.body)
  ) {
    if (req.body.projectId !== undefined && req.body.projectId !== projectId) {
      return next(
        new ApiError(400, "projectId in the body must match the URL"),
      );
    }
    req.body = { ...req.body, projectId };
  }

  next();
}

function monitorIdFromPath(req, res, next) {
  req.params.monitorId = req.params.id;
  next();
}

monitorRouter.get(
  "/projects/:projectId/monitors",
  projectIdFromPath,
  getMonitors,
); // tested
monitorRouter.post(
  "/projects/:projectId/monitors",
  projectIdFromPath,
  createNewMonitor,
); // tested
monitorRouter.get(
  "/monitors/:id/checks",
  monitorIdFromPath,
  getChecksForMonitor,
); // tested
monitorRouter.post(
  "/monitors/:id/check",
  monitorIdFromPath,
  monitorCheckRateLimiter,
  runMonitorCheck,
); // tested
monitorRouter.get("/monitors/:id", monitorIdFromPath, getMonitor); // tested
monitorRouter.patch(
  "/monitors/:id/pause",
  monitorIdFromPath,
  pauseExistingMonitor,
); // tested
monitorRouter.patch("/monitors/:id", monitorIdFromPath, updateExistingMonitor); // tested
monitorRouter.delete("/monitors/:id", monitorIdFromPath, deleteExistingMonitor); // tested

export default monitorRouter;
