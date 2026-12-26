import mongoose from "mongoose";
import {
  getDashboardSummary as fetchDashboardSummary,
  getIncidentById,
  getIncidents as fetchIncidents,
} from "../service/incidentService.js";
import ApiError from "../utils/apiError.js";
import asyncHandler from "../utils/asyncHandler.js";

function validateObjectId(value, label) {
  if (
    typeof value !== "string" ||
    !/^[a-f\d]{24}$/i.test(value) ||
    !mongoose.Types.ObjectId.isValid(value)
  ) {
    throw new ApiError(400, `Invalid ${label}`);
  }
  return value;
}

export const getIncidents = asyncHandler(async (req, res) => {
  const userId = validateObjectId(req.session?.userId, "User ID");
  const allowedQueryFields = new Set(["status", "projectId"]);
  const unexpectedField = Object.keys(req.query).find(
    (field) => !allowedQueryFields.has(field),
  );

  if (unexpectedField) {
    throw new ApiError(400, `Unexpected query field: ${unexpectedField}`);
  }

  if (
    req.query.status !== undefined &&
    !["open", "resolved", "ignored"].includes(req.query.status)
  ) {
    throw new ApiError(400, "Invalid incident status");
  }

  const projectId =
    req.query.projectId === undefined
      ? undefined
      : validateObjectId(req.query.projectId, "Project ID");
  const incidents = await fetchIncidents({
    userId,
    status: req.query.status,
    projectId,
  });

  return res.status(200).json({
    success: true,
    message: "Incidents fetched successfully",
    data: incidents,
  });
});

export const getIncident = asyncHandler(async (req, res) => {
  const userId = validateObjectId(req.session?.userId, "User ID");
  const incidentId = validateObjectId(req.params.id, "Incident ID");
  const incident = await getIncidentById({ incidentId, userId });

  return res.status(200).json({
    success: true,
    message: "Incident fetched successfully",
    data: incident,
  });
});

export const getDashboardSummary = asyncHandler(async (req, res) => {
  const userId = validateObjectId(req.session?.userId, "User ID");
  const summary = await fetchDashboardSummary({ userId });

  return res.status(200).json({
    success: true,
    message: "Dashboard summary fetched successfully",
    data: summary,
  });
});
