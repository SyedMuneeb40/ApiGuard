import mongoose from "mongoose";
import Incident from "../collection/incident.js";
import Monitor from "../collection/monitor.js";
import Project from "../collection/project.js";
import ApiError from "../utils/apiError.js";

function validateObjectId(value, label) {
  if (
    typeof value !== "string" ||
    !/^[a-f\d]{24}$/i.test(value) ||
    !mongoose.Types.ObjectId.isValid(value)
  ) {
    throw new ApiError(400, `Invalid ${label}`);
  }
  return new mongoose.Types.ObjectId(value);
}

export const getIncidents = async ({ userId, status, projectId }) => {
  const incidentFilter = {
    userId: validateObjectId(userId, "User ID"),
  };

  if (status !== undefined) {
    if (!["open", "resolved", "ignored"].includes(status)) {
      throw new ApiError(400, "Invalid incident status");
    }
    incidentFilter.status = status;
  }

  if (projectId !== undefined) {
    const validProjectId = validateObjectId(projectId, "Project ID");
    const project = await Project.findOne({
      _id: validProjectId,
      userId: incidentFilter.userId,
    }).select("_id");

    if (!project) {
      throw new ApiError(404, "Project not found");
    }

    const monitorIds = await Monitor.distinct("_id", {
      projectId: validProjectId,
      userId: incidentFilter.userId,
    });
    incidentFilter.monitorId = { $in: monitorIds };
  }

  return Incident.find(incidentFilter)
    .populate({ path: "monitorId", select: "name projectId" })
    .sort({ _id: -1 });
};

export const getIncidentById = async ({ incidentId, userId }) => {
  const incident = await Incident.findOne({
    _id: validateObjectId(incidentId, "Incident ID"),
    userId: validateObjectId(userId, "User ID"),
  }).populate({ path: "monitorId", select: "name projectId" });

  if (!incident) {
    throw new ApiError(404, "Incident not found");
  }

  return incident;
};

export const getDashboardSummary = async ({ userId }) => {
  const validUserId = validateObjectId(userId, "User ID");
  const [total, healthy, down, paused, openIncidents] = await Promise.all([
    Monitor.countDocuments({ userId: validUserId }),
    Monitor.countDocuments({
      userId: validUserId,
      state: "healthy",
      isPaused: { $ne: true },
    }),
    Monitor.countDocuments({
      userId: validUserId,
      state: "down",
      isPaused: { $ne: true },
    }),
    Monitor.countDocuments({ userId: validUserId, isPaused: true }),
    Incident.countDocuments({ userId: validUserId, status: "open" }),
  ]);

  return { total, healthy, down, paused, openIncidents };
};
