import mongoose from "mongoose";

const monitorSchema = new mongoose.Schema(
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
    name: {
      type: String,
      required: true,
      minlength: [3, "Monitor name must be at least 3 characters long"],
      maxlength: [100, "Monitor name must be at most 100 characters long"],
    },
    method: {
      type: String,
      enum: ["GET", "POST", "PUT", "DELETE", "PATCH"],
      required: true,
      trim: true,
    },
    path: {
      //Endpoint path for the monitor
      type: String,
      required: true,
      trim: true,
    },
    encryptedHeaders: {
      type: String,
      sparse: true, // This field is optional, so we set sparse to true
    },
    body: {
      //Requested Data for the monitor
      type: String,
      required: false,
      trim: true,
    },
    useAuth: {
      type: Boolean,
      default: true,
    },
    expectedStatus: {
      type: Number,
      required: true,
      validate: {
        validator: Number.isInteger,
        message: "{VALUE} is not an integer value",
      },
      validate: {
        validator: function (value) {
          return value >= 100 && value <= 599;
        },
        message: "{VALUE} is not a valid HTTP status code",
      },
      default: 200,
    },
    maxResponseTime: {
      type: Number,
      required: true,
      validate: {
        validator: Number.isInteger,
        message: "{VALUE} is not an integer value",
      },
      default: 5000,
    },
    sampleResponse: {
      type: String, // Use Mixed type to allow any data type for the sample response
      sparse: true,
    },
    responseScehma: {
      type: mongoose.Schema.Types.Mixed, // Use Mixed type to allow any data type for the response schema
      sparse: true,
    },
    intervalMinutes: {
      type: Number,
      required: true,
      validate: {
        validator: Number.isInteger,
        message: "{VALUE} is not an integer value",
      },
      default: 5,
    },
    idPath: {
      //test path for the monitor to extract an ID from the response
      type: String,
      required: false,
      trim: true,
      minlength: [1, "ID path must be at least 1 character long"],
      maxlength: [100, "ID path must be at most 100 characters long"],
    },
    cleanUp: {
      method: {
        type: String,
        enum: ["DELETE", "PUT", "POST", "PATCH"],
        required: false,
        trim: true,
      },
      path: {
        type: String,
        required: false,
        trim: true,
      },
      cleanUrl: {
        type: String,
        required: false,
        trim: true,
      },
    },
    isPaused: {
      type: Boolean,
      default: false,
      // Indicates if the monitor is currently paused
    },
    state: {
      type: String,
      enum: ["pending", "healthy", "failing", "down", "paused"],
      default: "healthy",
      // Represents the current state of the monitor
    },
    failCount: {
      type: Number,
      default: 0,
      // Counts the number of consecutive failures for the monitor
    },
    passCount: {
      type: Number,
      default: 0,
      // Counts the number of consecutive successful checks for the monitor
    },
    lastCheckedAt: {
      type: Date,
      default: null,
      // Stores the timestamp of the last time the monitor was checked
    },
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt fields
  },
);

monitorSchema.index({ projectId: 1, path: 1 }, { unique: true });

const Monitor = mongoose.model("Monitor", monitorSchema);

export default Monitor;
