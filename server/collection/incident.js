import mongoose from "mongoose";

const incidentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  monitorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Monitor",
    required: true,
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
    required: true,
    validate: {
      validator: function (value) {
        return Number.isInteger(value) && value >= 100 && value <= 599;
      },
      message: "{VALUE} must be a valid HTTP status integer (100-599)",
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
    //from which docs ai used to generate the solution
    type: [{ type: String, trim: true }],
  },
  resolvedAt: {
    type: Date,
  },
  alertSentAt: {
    type: Date,
  },
  recoverySentAt: {
    type: Date,
  },
});

incidentSchema.index({ monitorId: 1, status: 1 });

const Incident = mongoose.model("Incident", incidentSchema);

export default Incident;
