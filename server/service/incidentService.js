import mongoose from "mongoose";
import Incident from "../collection/incident.js";
import Monitor from "../collection/monitor.js";
import Project from "../collection/project.js";
import Document from "../collection/document.js";
import KnowledgeChunk from "../collection/knowledgeChunk.js";
import ApiError from "../utils/apiError.js";
import { createEmbedding } from "./embeddingService.js";
import { generateIncidentSolution } from "../config/geminiConfig.js";
import User from "../collection/user.js";
import { sendIncidentAlert } from "./emailService.js";
import {
  rankRelevantChunks,
  parseIncidentSolution,
} from "../utils/incidentAnalysis.js";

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

export const getIncidents = async ({
  userId,
  status,
  projectId,
  monitorId,
}) => {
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

    const monitorFilter = {
      projectId: validProjectId,
      userId: incidentFilter.userId,
    };
    if (monitorId !== undefined) {
      monitorFilter._id = validateObjectId(monitorId, "Monitor ID");
    }
    const monitorIds = await Monitor.distinct("_id", monitorFilter);
    if (monitorId !== undefined && monitorIds.length === 0) {
      throw new ApiError(404, "Monitor not found for this project");
    }
    incidentFilter.monitorId = { $in: monitorIds };
  } else if (monitorId !== undefined) {
    const validMonitorId = validateObjectId(monitorId, "Monitor ID");
    const monitor = await Monitor.findOne({
      _id: validMonitorId,
      userId: incidentFilter.userId,
    }).select("_id");
    if (!monitor) {
      throw new ApiError(404, "Monitor not found");
    }
    incidentFilter.monitorId = validMonitorId;
  }

  return Incident.find(incidentFilter)
    .populate({ path: "monitorId", select: "name projectId" })
    .sort({ _id: -1 });
};

export const recordMonitorOutcome = async ({ monitor, check, passed }) => {
  if (passed) {
    await Incident.findOneAndUpdate(
      { monitorId: monitor._id, status: "open" },
      {
        $set: {
          status: "resolved",
          resolvedAt: new Date(),
          recoverySentAt: new Date(),
          resolvedByCheckId: check._id,
        },
      },
    );
    return null;
  }

  let incident = await Incident.findOne({
    monitorId: monitor._id,
    status: "open",
  });
  let isNew = !incident;
  if (isNew) {
    try {
      incident = await Incident.create({
        userId: monitor.userId,
        projectId: monitor.projectId,
        monitorId: monitor._id,
        checkId: check._id,
        status: "open",
        failures: check.failures,
        httpStatus: check.httpStatus,
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
      incident = await Incident.findOne({
        monitorId: monitor._id,
        status: "open",
      });
      if (!incident) throw error;
      isNew = false;
    }
  }

  incident.checkId = check._id;
  incident.failures = check.failures;
  incident.httpStatus = check.httpStatus;
  await incident.save();
  if (!isNew && incident.aiStatus !== "failed") {
    if (incident.aiStatus !== "pending") {
      await sendIncidentAlertForIncident({ incident, monitor });
    }
    return incident;
  }

  incident.aiStatus = "pending";
  await incident.save();
  try {
    const problem = [
      `Monitor: ${monitor.name}`,
      `Request method: ${monitor.method}`,
      `HTTP status: ${check.httpStatus ?? "no response"}`,
      `Failure details: ${check.failures
        .join(" ")
        .replace(/https?:\/\/\S+/gi, "[target URL]")
        .replace(
          /(authorization|token|api[-_]?key|password)(["'\s:=]+)[^,\s"'&]+/gi,
          "$1$2[redacted]",
        )}`,
    ].join("\n");
    const queryEmbedding = await createEmbedding(problem);
    const chunks = await KnowledgeChunk.find({
      projectId: monitor.projectId,
      $or: [
        { monitorId: monitor._id },
        { monitorId: null },
        { monitorId: { $exists: false } },
      ],
    })
      .select("documentId text embeddings")
      .lean();
    const documentIds = [...new Set(chunks.map((chunk) => chunk.documentId))];
    const documents = await Document.find({
      _id: { $in: documentIds },
      projectId: monitor.projectId,
      userId: monitor.userId,
      status: "ready",
    })
      .select("fileName")
      .lean();
    const documentsById = new Map(
      documents.map((document) => [document._id.toString(), document]),
    );
    const relevantChunks = rankRelevantChunks({
      queryEmbedding,
      chunks: chunks.filter((chunk) =>
        documentsById.has(chunk.documentId.toString()),
      ),
      limit: 5,
      minimumSimilarity: 0.25,
    });
    const sources = relevantChunks.map((match, index) => {
      const document = documentsById.get(match.chunk.documentId.toString());
      return {
        label: `S${index + 1}`,
        documentId: match.chunk.documentId,
        chunkId: match.chunk._id,
        fileName: document.fileName,
        similarity: match.similarity,
        excerpt: match.chunk.text.slice(0, 1200),
      };
    });
    const generatedText = await generateIncidentSolution({ problem, sources });
    const generated = parseIncidentSolution(generatedText);
    if (
      generated.sourceReferences.some(
        (reference) =>
          !sources.some((_, index) => reference === `S${index + 1}`),
      )
    ) {
      throw new Error("Gemini cited a source that was not provided.");
    }
    incident.aiExplanation = generated.explanation;
    incident.aiSolution = generated.solution;
    incident.aiSourceReferences = generated.sourceReferences;
    incident.aiSource = sources.filter((source, index) =>
      generated.sourceReferences.includes(`S${index + 1}`),
    );
    incident.aiStatus = "complete";
    incident.aiError = undefined;
  } catch (error) {
    incident.aiStatus = "failed";
    incident.aiError = error.message;
    console.error(`Incident analysis failed for ${incident._id}:`, error);
  }
  await incident.save();
  await sendIncidentAlertForIncident({ incident, monitor });
  return incident;
};

async function sendIncidentAlertForIncident({ incident, monitor }) {
  const retrySendingBefore = new Date(Date.now() - 5 * 60 * 1000);
  const claimedIncident = await Incident.findOneAndUpdate(
    {
      _id: incident._id,
      alertSentAt: { $exists: false },
      $or: [
        { alertStatus: { $in: ["pending", "failed"] } },
        {
          alertStatus: "sending",
          alertAttemptAt: { $lt: retrySendingBefore },
        },
      ],
    },
    {
      $set: {
        alertStatus: "sending",
        alertAttemptAt: new Date(),
      },
      $unset: { alertError: "" },
    },
    { returnDocument: "after" },
  );
  if (!claimedIncident) return;

  try {
    const [user, project] = await Promise.all([
      User.findById(monitor.userId).select("email"),
      Project.findOne({
        _id: monitor.projectId,
        userId: monitor.userId,
      }).select("name"),
    ]);
    if (!user?.email) {
      throw new ApiError(404, "Incident owner email address was not found.");
    }
    await sendIncidentAlert({
      recipient: user.email,
      incident,
      monitor,
      projectName: project?.name,
    });
    await Incident.updateOne(
      { _id: incident._id, alertStatus: "sending" },
      {
        $set: {
          alertStatus: "sent",
          alertSentAt: new Date(),
        },
        $unset: { alertError: "" },
      },
    );
  } catch (error) {
    await Incident.updateOne(
      { _id: incident._id, alertStatus: "sending" },
      {
        $set: {
          alertStatus: "failed",
          alertError: error.message,
        },
      },
    );
    console.error(`Incident email alert failed for ${incident._id}:`, error);
  }
}

export const updateIncidentStatus = async ({ incidentId, userId, status }) => {
  const incident = await Incident.findOne({
    _id: validateObjectId(incidentId, "Incident ID"),
    userId: validateObjectId(userId, "User ID"),
  });
  if (!incident) throw new ApiError(404, "Incident not found");
  if (
    status === "open" &&
    (await Incident.exists({
      monitorId: incident.monitorId,
      status: "open",
      _id: { $ne: incident._id },
    }))
  ) {
    throw new ApiError(409, "This monitor already has an open incident");
  }

  incident.status = status;
  incident.resolvedAt = status === "resolved" ? new Date() : undefined;
  incident.recoverySentAt =
    status === "resolved" ? incident.resolvedAt : undefined;
  await incident.save();
  return incident;
};

export const deleteIncident = async ({ incidentId, userId }) => {
  const incident = await Incident.findOneAndDelete({
    _id: validateObjectId(incidentId, "Incident ID"),
    userId: validateObjectId(userId, "User ID"),
  });
  if (!incident) throw new ApiError(404, "Incident not found");
  return incident;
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
