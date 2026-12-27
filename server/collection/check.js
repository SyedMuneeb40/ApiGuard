import mongoose from "mongoose";

const checkSchema = new mongoose.Schema(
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
    passed: {
      type: Boolean,
      required: true,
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
    responseTime: {
      type: Number,
      required: true,
      validate: {
        validator: Number.isInteger,
        message: "{VALUE} is not an integer value",
      },
    },
    failures: {
      type: [{ type: String, trim: true }],
    },
  },
  {
    timestamps: true,
  },
);

checkSchema.index({ userId: 1, projectId: 1, monitorId: 1, createdAt: -1 });
checkSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 60 }); // Expire after 30 minutes

const Check = mongoose.model("Check", checkSchema);

export default Check;
