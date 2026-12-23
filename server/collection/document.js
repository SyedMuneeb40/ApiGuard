import mongoose from "mongoose";

const documentSchema = new mongoose.Schema({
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
    //optional, if the document is related to a specific monitor
    type: mongoose.Schema.Types.ObjectId,
    ref: "Monitor",
    required: false,
  },
  fileName: {
    type: String,
    required: true,
    trim: true,
  },
  cloudflareFileKey: {
    type: String,
    required: true,
    trim: true,
  },
  fileType: {
    type: String,
    enum: ["pdf", "txt", "md", "docx"],
    required: true,
    trim: true,
  },
  filePath: {
    type: String,
    required: false,
    trim: true,
  },
  fileSize: {
    type: Number,
    required: true,
  },
  status: {
    type: String,
    enum: ["processing", "ready", "failed"],
    default: "processing",
    required: true,
  },
  errorMessage: {
    type: String,
    trim: true,
    required: false,
  },
});

documentSchema.index(
  { projectId: 1, monitorId: 1, fileName: 1 },
  { unique: true },
);

const Document = mongoose.model("Document", documentSchema);

export default Document;
