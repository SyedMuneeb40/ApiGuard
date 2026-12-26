import mongoose from "mongoose";
import {
  addMonitor,
  checkMonitor,
  deleteMonitor,
  getAllMonitor,
  getMonitorById,
  getMonitorChecks,
  pauseMonitor,
  updateMonitor,
} from "../service/monitorService.js";
import ApiError from "../utils/apiError.js";
import asyncHandler from "../utils/asyncHandler.js";

const createFields = new Set([
  "projectId",
  "name",
  "method",
  "path",
  "encryptedHeaders",
  "body",
  "useAuth",
  "expectedStatus",
  "maxResponseTime",
  "sampleResponse",
  "responseScehma",
  "intervalMinutes",
  "idPath",
  "cleanUp",
  "isPaused",
]);
const updateFields = new Set(
  [...createFields].filter((field) => field !== "projectId"),
);
const monitorMethods = new Set(["GET", "POST", "PUT", "DELETE", "PATCH"]);
const cleanupMethods = new Set(["DELETE", "PUT", "POST", "PATCH"]);
const cleanupFields = new Set(["method", "path", "cleanUrl"]);

function requestObject(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ApiError(400, `${label} must be an object`);
  }
  return value;
}

function rejectUnknownFields(value, allowed, label) {
  const unexpected = Object.keys(value).filter((field) => !allowed.has(field));
  if (unexpected.length) {
    throw new ApiError(400, `Unexpected ${label} field: ${unexpected[0]}`);
  }
}

function validateObjectId(value, label) {
  const id =
    typeof value === "string"
      ? value
      : value instanceof mongoose.Types.ObjectId
        ? value.toHexString()
        : null;
  if (
    !id ||
    !/^[a-f\d]{24}$/i.test(id) ||
    !mongoose.Types.ObjectId.isValid(id)
  ) {
    throw new ApiError(400, `Invalid ${label}`);
  }
  return id;
}

function getUserId(req) {
  const userId = req.session?.userId;
  return validateObjectId(userId, "User ID");
}

function validateString(value, field, { required = false, min, max } = {}) {
  if (value === undefined && !required) return;
  if (typeof value !== "string" || (required && value.trim() === "")) {
    throw new ApiError(
      400,
      `${field} must be a string${required ? " and is required" : ""}`,
    );
  }
  if (min !== undefined && value.length < min) {
    throw new ApiError(400, `${field} must be at least ${min} characters long`);
  }
  if (max !== undefined && value.length > max) {
    throw new ApiError(400, `${field} must be at most ${max} characters long`);
  }
}

function validateMonitorData(data, { creating = false } = {}) {
  requestObject(data, "Request body");
  rejectUnknownFields(data, creating ? createFields : updateFields, "monitor");

  if (creating) {
    validateObjectId(data.projectId, "Project ID");
    validateString(data.name, "name", { required: true, min: 3, max: 100 });
    validateString(data.path, "path", { required: true });
    if (typeof data.method !== "string" || !monitorMethods.has(data.method)) {
      throw new ApiError(400, "Invalid monitor method");
    }
  }

  if (data.name !== undefined) {
    validateString(data.name, "name", { required: true, min: 3, max: 100 });
  }
  if (
    data.method !== undefined &&
    (typeof data.method !== "string" || !monitorMethods.has(data.method))
  ) {
    throw new ApiError(400, "Invalid monitor method");
  }

  for (const field of [
    "path",
    "encryptedHeaders",
    "body",
    "sampleResponse",
    "idPath",
  ]) {
    if (data[field] !== undefined) {
      validateString(
        data[field],
        field,
        field === "idPath" ? { required: true, min: 1, max: 100 } : {},
      );
    }
  }
  if (data.useAuth !== undefined && typeof data.useAuth !== "boolean") {
    throw new ApiError(400, "useAuth must be a boolean value");
  }
  if (data.isPaused !== undefined && typeof data.isPaused !== "boolean") {
    throw new ApiError(400, "isPaused must be a boolean value");
  }
  for (const field of [
    "expectedStatus",
    "maxResponseTime",
    "intervalMinutes",
  ]) {
    if (data[field] !== undefined) {
      const value = data[field];
      const valid =
        Number.isInteger(value) &&
        (field === "expectedStatus" ? value >= 100 && value <= 599 : value > 0);
      if (!valid) {
        throw new ApiError(
          400,
          field === "expectedStatus"
            ? "expectedStatus must be an integer from 100 to 599"
            : `${field} must be a positive integer`,
        );
      }
    }
  }

  if (data.cleanUp !== undefined) {
    requestObject(data.cleanUp, "cleanUp");
    rejectUnknownFields(data.cleanUp, cleanupFields, "cleanUp");
    if (
      data.cleanUp.method !== undefined &&
      (typeof data.cleanUp.method !== "string" ||
        !cleanupMethods.has(data.cleanUp.method))
    ) {
      throw new ApiError(400, "Invalid cleanUp method");
    }
    for (const field of ["path", "cleanUrl"]) {
      if (data.cleanUp[field] !== undefined) {
        validateString(data.cleanUp[field], `cleanUp.${field}`);
      }
    }
  }
}

function safeMonitor(monitor) {
  if (Array.isArray(monitor)) return monitor.map(safeMonitor);
  if (!monitor) return monitor;
  const result =
    typeof monitor.toObject === "function"
      ? monitor.toObject()
      : { ...monitor };
  delete result.encryptedHeaders;
  return result;
}

function paginationValue(value, field, fallback, max) {
  if (value === undefined) return fallback;
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
    throw new ApiError(400, `${field} must be a positive integer`);
  }
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number > max) {
    throw new ApiError(400, `${field} must not exceed ${max}`);
  }
  return number;
}

function rejectActionBody(body) {
  if (body === undefined) return;
  requestObject(body, "Request body");
  rejectUnknownFields(body, new Set(), "request");
}

export const getMonitors = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  rejectUnknownFields(req.query, new Set(["projectId"]), "query");
  validateObjectId(req.query.projectId, "Project ID");

  const monitors = await getAllMonitor({
    projectId: req.query.projectId,
    userId,
  });
  return res.status(200).json({
    success: true,
    message: "Monitors fetched successfully",
    data: safeMonitor(monitors),
  });
});

export const createNewMonitor = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  const data = requestObject(req.body, "Request body");
  validateMonitorData(data, { creating: true });

  const monitor = await addMonitor({ data: { ...data, userId } });
  return res.status(201).json({
    success: true,
    message: "Monitor created successfully",
    data: safeMonitor(monitor),
  });
});

export const getMonitor = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  validateObjectId(req.params.monitorId, "Monitor ID");
  const monitor = await getMonitorById({
    monitorId: req.params.monitorId,
    userId,
  });
  return res.status(200).json({
    success: true,
    message: "Monitor fetched successfully",
    data: safeMonitor(monitor),
  });
});

export const updateExistingMonitor = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  validateObjectId(req.params.monitorId, "Monitor ID");
  const data = requestObject(req.body, "Request body");
  validateMonitorData(data);
  if (Object.keys(data).length === 0) {
    throw new ApiError(400, "At least one monitor field is required");
  }
  const monitor = await updateMonitor({
    monitorId: req.params.monitorId,
    userId,
    data,
  });
  return res.status(200).json({
    success: true,
    message: "Monitor updated successfully",
    data: safeMonitor(monitor),
  });
});

export const pauseExistingMonitor = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  validateObjectId(req.params.monitorId, "Monitor ID");
  rejectActionBody(req.body);
  const monitor = await pauseMonitor({
    monitorId: req.params.monitorId,
    userId,
  });
  return res.status(200).json({
    success: true,
    message: `Monitor ${monitor.isPaused ? "paused" : "unpaused"} successfully`,
    data: safeMonitor(monitor),
  });
});

export const deleteExistingMonitor = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  validateObjectId(req.params.monitorId, "Monitor ID");
  await deleteMonitor({ monitorId: req.params.monitorId, userId });
  return res.status(200).json({
    success: true,
    message: "Monitor deleted successfully",
  });
});

export const getChecksForMonitor = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  validateObjectId(req.params.monitorId, "Monitor ID");
  rejectUnknownFields(req.query, new Set(["page", "limit"]), "query");
  const page = paginationValue(req.query.page, "page", 1, 10000);
  const limit = paginationValue(req.query.limit, "limit", 10, 100);
  const result = await getMonitorChecks({
    monitorId: req.params.monitorId,
    userId,
    page,
    limit,
  });
  return res.status(200).json({
    success: true,
    message: "Monitor checks fetched successfully",
    data: { ...result, checks: safeMonitor(result.checks) },
  });
});

export const runMonitorCheck = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  validateObjectId(req.params.monitorId, "Monitor ID");
  rejectActionBody(req.body);
  const result = await checkMonitor({
    monitorId: req.params.monitorId,
    userId,
  });
  return res.status(200).json({
    success: true,
    message: "Monitor check completed successfully",
    data: safeMonitor(result),
  });
});
