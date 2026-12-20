import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    name: {
      type: String,
      required: true,
      minlength: [3, "Project name must be at least 3 characters long"],
      maxlength: [100, "Project name must be at most 100 characters long"],
    },
    baseUrl: {
      type: String,
      required: true,
    },
    isPaused: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    discriminatorKey: "auth", // Add this line to specify the discriminator key
  },
);

projectSchema.index({ userId: 1, name: 1 }, { unique: true });

const Project = mongoose.model("Project", projectSchema);

export default Project;
