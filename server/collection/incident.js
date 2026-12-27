import mongoose from "mongoose";

const incidentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    monitorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Monitor",
      required: true,
    },
    checkId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Check",
    },
    resolvedByCheckId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Check",
    },
    status: {
      type: String,
      enum: ["open", "resolved", "ignored"],
      required: true,
    },
    failures: {
      type: [{ type: String, trim: true }],
    },
    httpStatus: {
      type: Number,
      default: null,
      validate: {
        validator: function (value) {
          return (
            value === null ||
            (Number.isInteger(value) && value >= 100 && value <= 599)
          );
        },
        message: "{VALUE} must be null or a valid HTTP status integer (100-599)",
      },
    },
    aiExplanation: {
      type: String,
      trim: true,
    },
    aiSolution: {
      type: [{ type: String, trim: true }],
    },
    aiSource: {
      type: [
        new mongoose.Schema(
          {
            documentId: {
              type: mongoose.Schema.Types.ObjectId,
              ref: "Document",
              required: true,
            },
            chunkId: {
              type: mongoose.Schema.Types.ObjectId,
              ref: "KnowledgeChunk",
              required: true,
            },
            fileName: { type: String, required: true },
            similarity: { type: Number, required: true },
            excerpt: { type: String, required: true },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    aiSourceReferences: {
      type: [{ type: String, trim: true }],
      default: [],
    },
    aiStatus: {
      type: String,
      enum: ["pending", "complete", "failed"],
      default: "pending",
      required: true,
    },
    aiError: {
      type: String,
      trim: true,
    },
    resolvedAt: {
      type: Date,
    },
    alertSentAt: {
      type: Date,
    },
    alertStatus: {
      type: String,
      enum: ["pending", "sending", "sent", "failed"],
      default: "pending",
      required: true,
    },
    alertAttemptAt: {
      type: Date,
    },
    alertError: {
      type: String,
      trim: true,
    },
    recoverySentAt: {
      type: Date,
    },
  },
  { timestamps: true },
);

incidentSchema.index({ monitorId: 1, status: 1 });
incidentSchema.index(
  { monitorId: 1 },
  { unique: true, partialFilterExpression: { status: "open" } },
);
incidentSchema.index({ userId: 1, projectId: 1, createdAt: -1 });

const Incident = mongoose.model("Incident", incidentSchema);

export default Incident;
