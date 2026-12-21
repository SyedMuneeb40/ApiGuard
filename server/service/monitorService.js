import mongoose from "mongoose";
import Monitor from "../models/monitorModel.js";
import Project from "../models/projectModel.js";
import ApiError from "../utils/ApiError.js";
import Check from "../models/checkModel.js";

async function validateData(data) {
  if (!data || data === undefined || data === null) {
    throw new Error("Data is required");
  }
}

async function validateObjectId(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid ObjectId");
  }
  return mongoose.Types.ObjectId(id);
}

async function verifyProjectUser({ projectId, userId }) {
  // Implementation for verifying project user
  projectId = await validateObjectId(projectId);
  userId = await validateObjectId(userId);

  const project = await Project.findById(projectId);
  if (!project) {
    throw new Error("Project not found");
  }
  if (project.userId.toString() !== userId.toString()) {
    throw new Error("Unauthorised access to this project");
  }
  return project;
}

export const getAllMonitor = async ({ porjectId, userId }) => {
  try {
    await validateData(porjectId);
    await validateData(userId);
    const project = await verifyProjectUser(porjectId, userId);
    const monitors = await Monitor.find({ projectId: project._id });
    return monitors;
  } catch (error) {
    throw new ApiError(500, error.message);
  }
};

export const addMonitor = async ({ data }) => {
  try {
    await validateData(data);
    const projectId = data?.projectId;
    const userId = data?.userId;
    const project = await verifyProjectUser(projectId, userId);
    const monitor = await Monitor.create({
      ...data,
      projectId: project._id,
      userId: project.userId,
    });

    if (!monitor) {
      throw new ApiError(500, "Failed to create monitor");
    }

    return monitor;
  } catch (error) {
    throw new ApiError(500, error.message);
  }
};

export const getMonitorById = async ({ monitorId, userId }) => {
  try {
    await validateData(monitorId);
    await validateData(userId);
    monitorId = await validateObjectId(monitorId);
    userId = await validateObjectId(userId);

    const monitor = await Monitor.findById(monitorId);
    if (!monitor) {
      throw new ApiError(404, "Monitor not found");
    }
    if (monitor.userId.toString() !== userId.toString()) {
      throw new ApiError(403, "Unauthorised access to this monitor");
    }
    return monitor;
  } catch (error) {
    throw new ApiError(500, error.message);
  }
};

export const updateMonitor = async ({ monitorId, data, userId }) => {
  try {
    await validateData(monitorId);
    await validateData(data);
    await validateData(userId);
    monitorId = await validateObjectId(monitorId);
    userId = await validateObjectId(userId);

    const monitor = await Monitor.findById(monitorId);
    if (!monitor) {
      throw new ApiError(404, "Monitor not found");
    }
    if (monitor.userId.toString() !== userId.toString()) {
      throw new ApiError(403, "Unauthorised access to this monitor");
    }

    if (data?.projectId || data?.userId) {
      throw new ApiError(400, "Cannot update projectId or userId");
    }

    const updatedMonitor = await Monitor.findByIdAndUpdate(monitorId, data, {
      new: true,
    });
    if (!updatedMonitor) {
      throw new ApiError(500, "Failed to update monitor");
    }

    return updatedMonitor;
  } catch (error) {
    throw new ApiError(500, error.message);
  }
};

export const pauseMonitor = async ({ monitorId, userId }) => {
  try {
    await validateData(monitorId);
    await validateData(userId);
    monitorId = await validateObjectId(monitorId);
    userId = await validateObjectId(userId);
    const monitor = await Monitor.findById(monitorId);
    if (!monitor) {
      throw new ApiError(404, "Monitor not found");
    }
    if (monitor.userId.toString() !== userId.toString()) {
      throw new ApiError(403, "Unauthorised access to this monitor");
    }
    monitor.paused = monitor.paused ? false : true;
    const updatedMonitor = await monitor.save();
    if (!updatedMonitor) {
      throw new ApiError(500, "Failed to update monitor");
    }
    return updatedMonitor;
  } catch (error) {
    throw new ApiError(500, error.message);
  }
};

export const deleteMonitor = async ({ monitorId, userId }) => {
  try {
    await validateData(monitorId);
    await validateData(userId);
    monitorId = await validateObjectId(monitorId);
    userId = await validateObjectId(userId);
    const monitor = await Monitor.findById(monitorId);
    if (!monitor) {
      throw new ApiError(404, "Monitor not found");
    }
    if (monitor.userId.toString() !== userId.toString()) {
      throw new ApiError(403, "Unauthorised access to this monitor");
    }
    const deletedMonitor = await Monitor.findByIdAndDelete(monitorId);
    if (!deletedMonitor) {
      throw new ApiError(500, "Failed to delete monitor");
    }
    return deletedMonitor;
  } catch (error) {
    throw new ApiError(500, error.message);
  }
};

export const getMonitorChecks = async ({
  monitorId,
  userId,
  page = 1,
  limit = 10,
}) => {
  try {
    await validateData(monitorId);
    await validateData(userId);
    monitorId = await validateObjectId(monitorId);
    userId = await validateObjectId(userId);
    const monitor = await Monitor.findById(monitorId);
    if (!monitor) {
      throw new ApiError(404, "Monitor not found");
    }
    if (monitor.userId.toString() !== userId.toString()) {
      throw new ApiError(403, "Unauthorised access to this monitor");
    }

    const checks = await Check.find({ monitorId })
      .skip((page - 1) * limit)
      .limit(limit)
      .sort({ createdAt: -1 });

    const totalChecks = await Check.countDocuments({ monitorId });

    return {
      checks,
      totalChecks,
      totalPages: Math.ceil(totalChecks / limit),
      currentPage: Number(page),
    };
  } catch (error) {
    throw new ApiError(500, error.message);
  }
};
