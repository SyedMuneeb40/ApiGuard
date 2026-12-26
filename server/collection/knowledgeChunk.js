import mongoose from "mongoose";

const knowledgeChunkSchema = new mongoose.Schema({
  documentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Document",
    required: true,
  },
  projectId: {
    //specific or global
    type: mongoose.Schema.Types.ObjectId,
    ref: "Project",
    required: false,
  },
  monitorId: {
    //specific or all
    type: mongoose.Schema.Types.ObjectId,
    ref: "Monitor",
    required: false,
  },
  source: {
    type: String,
    required: true,
  },
  text: {
    type: String,
    required: true,
  },
  embeddings: {
    type: [Number],
    required: true,
  },
});

knowledgeChunkSchema.index({ documentId: 1, projectId: 1, monitorId: 1 });

const KnowledgeChunk = mongoose.model("KnowledgeChunk", knowledgeChunkSchema);

export default KnowledgeChunk;
