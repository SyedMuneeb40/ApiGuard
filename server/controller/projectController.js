import {
  createProject,
  updateProject,
  projectById,
  projects,
  deleteProject,
  changePauseStatus,
  testAuthentication,
} from "../service/projectService.js";

import ApiError from "../utils/apiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import mongoose from "mongoose";
import { buildLoginProjectData } from "../utils/buildLoginProjectData.js";

const authTypes = ["login", "apiKey", "session"];

function dataValidationController(data) {
  if (typeof data !== "string" || data.trim() === "") {
    throw new ApiError(400, "Data is required and must be a string");
  }
}
export const getprojects = asyncHandler(async (req, res) => {
  const userId = req.session.userId;

  const projectList = await projects(userId);

  return res.status(200).json({
    success: true,
    message: "Projects fetched successfully",
    data: projectList,
  });
});

export const getProjectById = asyncHandler(async (req, res) => {
  const userId = req.session.userId;
  const projectId = req.params.projectId;

  const project = await projectById(userId, projectId);

  return res.status(200).json({
    success: true,
    message: "Project fetched successfully",
    data: project,
  });
});

export const createNewProject = asyncHandler(async (req, res) => {
  const userId = req.session.userId;
  const { name, baseUrl, auth } = req.body;

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(400, "Invalid User ID");
  }

  dataValidationController(name);
  dataValidationController(baseUrl);
  dataValidationController(auth);

  if (!authTypes.includes(auth)) {
    throw new ApiError(400, "Invalid Authentication Type");
  }

  if (auth === "login") {
    const {
      loginUrl,
      usernameField,
      passwordField,
      usernameKey,
      passwordKey,
      tokenPath,
    } = req.body;
    dataValidationController(loginUrl);
    dataValidationController(usernameField);
    dataValidationController(passwordField);
    dataValidationController(usernameKey);
    dataValidationController(passwordKey);
    dataValidationController(tokenPath);

    const projectData = buildLoginProjectData({
      userId,
      baseUrl,
      name,
      loginUrl,
      usernameField,
      passwordField,
      usernameKey,
      passwordKey,
      tokenPath,
    });

    const project = await createProject({ userId, data: projectData });

    if (!project) {
      throw new ApiError(
        400,
        "Project creation failed with login authentication. Please check the provided data and try again.",
      );
    }

    return res.status(201).json({
      success: true,
      message: "Project created successfully",
      data: project,
    });
  }

  if (auth === "apiKey") {
    const { headerName, encryptedToken, testApiUrl } = req.body;
    dataValidationController(headerName);
    dataValidationController(encryptedToken);
    dataValidationController(testApiUrl);

    const projectData = {
      userId,
      baseUrl,
      name,
      auth,
      headerName,
      encryptedToken,
      testApiUrl,
    };

    const project = await createProject({ userId, data: projectData });

    if (!project) {
      throw new ApiError(
        400,
        "Project creation failed with API Key authentication. Please check the provided data and try again.",
      );
    }

    return res.status(201).json({
      success: true,
      message: "Project created successfully",
      data: project,
    });
  }

  if (auth === "session") {
    const {
      loginUrl,
      usernameField,
      passwordField,
      usernameKey,
      passwordKey,
      cookieName,
    } = req.body;
    dataValidationController(loginUrl);
    dataValidationController(usernameField);
    dataValidationController(passwordField);
    dataValidationController(cookieName);
    dataValidationController(usernameKey);
    dataValidationController(passwordKey);

    const credentials = [usernameField, passwordField];

    const projectData = {
      userId,
      baseUrl,
      name,
      auth,
      usernameKey,
      passwordKey,
      loginUrl,
      encryptedSecret: credentials,
      cookieName,
    };

    const project = await createProject({ userId, data: projectData });

    if (!project) {
      throw new ApiError(
        400,
        "Project creation failed with Session authentication. Please check the provided data and try again.",
      );
    }

    return res.status(201).json({
      success: true,
      message: "Project created successfully",
      data: project,
    });
  }
});

export const updateExistingProject = asyncHandler(async (req, res) => {
  const userId = req.session.userId;
  const projectId = req.params.projectId;
  const data = { ...req.body };

  const project = await updateProject({ userId, projectId, data });
  if (!project) {
    throw new ApiError(
      400,
      "Project update failed. Please check the provided data and try again.",
    );
  }
  return res.status(200).json({
    success: true,
    message: "Project updated successfully",
    data: project,
  });
});

export const deleteExistingProject = asyncHandler(async (req, res) => {
  const userId = req.session.userId;
  const projectId = req.params.projectId;

  const result = await deleteProject(userId, projectId);

  return res.status(200).json({
    success: true,
    message: "Project deleted successfully",
  });
});

export const projectPausedStatus = asyncHandler(async (req, res) => {
  const userId = req.session.userId;
  const projectId = req.params.projectId;
  const { isPaused } = req.body;

  if (typeof isPaused !== "boolean") {
    throw new ApiError(400, "isPaused must be a boolean value");
  }

  const project = await changePauseStatus({ userId, projectId, isPaused });

  return res.status(200).json({
    success: true,
    message: `Project ${isPaused ? "paused" : "unpaused"} successfully`,
    data: project,
  });
});

export const testProjectAuthentication = asyncHandler(async (req, res) => {
  const userId = req.session.userId;
  const projectId = req.params.projectId;

  const response = await testAuthentication({ userId, projectId });
  if (!response) {
    throw new ApiError(
      400,
      "Project authentication test failed. Please check the provided data and try again.",
    );
  }

  return res.status(200).json({
    success: true,
    message: "Project authentication test passed successfully",
    data: response,
  });
});
