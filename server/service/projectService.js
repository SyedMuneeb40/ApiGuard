import Project from "../collection/project.js";
import ApiError from "../utils/ApiError.js";
import mongoose from "mongoose";
import dataValidation from "./AuthService.js";
import Cryptr from "cryptr";
import { buildSafeUrl } from "../utils/urlBuilder.js";
import {
  loginAuth,
  apiKey,
  session,
} from "../collection/discriminatorModels.js";
import axios from "axios";
import { getJwtFromResponse } from "../utils/extractJwtFromResponse.js";
import { buildApiKeyHeader } from "../utils/buildApiKeyHeader.js";

const cryptr = new Cryptr(process.env.CRYPTR_SECRET);

const authTypes = ["login", "apiKey", "session"];

export const projects = async (userId) => {
  dataValidation(userId);

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(400, "Invalid User ID");
  }

  return await Project.find({ userId });
};

export const createProject = async ({ userId, data }) => {
  dataValidation(userId);
  dataValidation(data.name);
  dataValidation(data.baseUrl);
  dataValidation(data.auth);

  const { name, baseUrl, auth } = data;

  const basePayload = {
    userId,
    name,
    baseUrl,
    auth,
  };

  let projectModel;

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(400, "Invalid User ID");
  }

  if (!authTypes.includes(auth)) {
    throw new ApiError(
      400,
      "Invalid auth type. Must be one of: login, apiKey, session",
    );
  }

  if (auth === "login") {
    projectModel = loginAuth;
    const { loginUrl, tokenPath, encryptedSecret } = data;

    if (
      !loginUrl ||
      !tokenPath ||
      !encryptedSecret ||
      !Array.isArray(encryptedSecret) ||
      encryptedSecret.length !== 2 ||
      encryptedSecret.some((e) => !e)
    ) {
      throw new ApiError(
        400,
        "Login URL, Token Path and Encrypted Secret are required for login authentication",
      );
    }

    const encryptSecret = encryptedSecret.map((e) => cryptr.encrypt(e));

    return await projectModel.create({
      ...basePayload,
      loginUrl,
      tokenPath,
      encryptedSecret: encryptSecret,
    });
  }

  if (auth === "apiKey") {
    projectModel = apiKey;
    const { headerName, encryptedToken, testApiUrl } = data;

    if (!headerName || !encryptedToken || !testApiUrl) {
      throw new ApiError(
        400,
        "Header Name and Encrypted Token are required for API Key authentication",
      );
    }

    const encryptToken = cryptr.encrypt(encryptedToken);
    return await projectModel.create({
      ...basePayload,
      headerName,
      encryptedToken: encryptToken,
      testApiUrl,
    });
  }

  if (auth === "session") {
    projectModel = session;
    const { loginUrl, encryptedSecret, cookieName, usernameKey, passwordKey } =
      data;

    if (
      !loginUrl ||
      !encryptedSecret ||
      !cookieName ||
      !Array.isArray(encryptedSecret) ||
      encryptedSecret.length !== 2 ||
      encryptedSecret.some((e) => !e)
    ) {
      throw new ApiError(
        400,
        "Login URL, Encrypted Secret and Cookie Name are required for Session authentication",
      );
    }

    const encryptSecret = encryptedSecret.map((e) => cryptr.encrypt(e));

    return await projectModel.create({
      ...basePayload,
      loginUrl,
      cookieName,
      usernameKey,
      passwordKey,
      encryptedSecret: encryptSecret,
    });
  }
};

export const projectById = async (userId, projectId) => {
  dataValidation(projectId);
  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    throw new ApiError(400, "Invalid Project ID");
  }
  const project = await Project.findOne({ _id: projectId, userId });
  if (!project) {
    throw new ApiError(404, "Project not found or user unauthorized");
  }
  return project;
};

export const updateProject = async ({ userId, projectId, data }) => {
  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    throw new ApiError(400, "Invalid Project ID");
  }
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(400, "Invalid User ID");
  }
  if (!data || typeof data !== "object") {
    throw new ApiError(400, "Data must be a valid object");
  }
  const project = await Project.findOneAndUpdate(
    { _id: projectId, userId },
    { $set: data },
    { new: true, runValidators: true },
  );

  if (!project) {
    throw new ApiError(404, "Project not found or user unauthorized");
  }

  return project;
};

export const changePauseStatus = async ({ isPaused, userId, projectId }) => {
  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    throw new ApiError(400, "Invalid Project ID");
  }
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(400, "Invalid User ID");
  }
  const project = await Project.findOneAndUpdate(
    { _id: projectId, userId },
    { $set: { isPaused } },
    { new: true, runValidators: true },
  );

  if (!project) {
    throw new ApiError(404, "Project not found or user unauthorized");
  }
  return project;
};

export const testAuthentication = async ({ userId, projectId }) => {
  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    throw new ApiError(400, "Invalid Project ID");
  }
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(400, "Invalid User ID");
  }
  const project = await Project.findOne({ _id: projectId, userId });

  if (!project) {
    throw new ApiError(404, "Project not found or user unauthorized");
  }

  const baseUrl = project.baseUrl;
  const authType = project.auth;

  if (authType === "login") {
    const { loginUrl, tokenPath, encryptedSecret } = project;
    const decryptSecret = encryptedSecret.map((e) => cryptr.decrypt(e));

    const completeLoginUrl = buildSafeUrl(baseUrl, loginUrl);

    console.log("Complete Login URL:", completeLoginUrl); //Api for checking login URL for test
    // You can now use completeLoginUrl to make a request and test the authentication

    const response = await axios.post(
      completeLoginUrl,
      {
        email: decryptSecret[0],
        password: decryptSecret[1],
      },
      {
        timeout: 5000, // Set a timeout for the request
      },
    );

    if (response.status !== 200) {
      throw new ApiError(
        400,
        "Authentication failed: Unable to login and retrieve token from the provided login URL",
      );
    }

    if (response.status === 200) {
      const token = await getJwtFromResponse(
        authType,
        tokenPath,
        response.data,
      );
      if (
        typeof token === "string" &&
        token.trim() !== "" &&
        token !== "undefined"
      ) {
        project.encryptedToken = cryptr.encrypt(token);
        await project.save();
        return { success: true, message: "Authentication successful" };
      } else {
        throw new ApiError(
          400,
          "Authentication failed: Token not found in response",
        );
      }
    }
  }

  if (authType === "apiKey") {
    const { headerName, encryptedToken, testApiUrl } = project;
    const decryptedToken = cryptr.decrypt(encryptedToken);
    const apiKeyHeader = buildApiKeyHeader(headerName, decryptedToken);

    const completeTestApiUrl = buildSafeUrl(baseUrl, testApiUrl);

    try {
      const response = await axios.get(completeTestApiUrl, {
        headers: apiKeyHeader,
        timeout: 5000,
      });

      return {
        success: true,
        message: "API Key authentication successful",
        status: response.status,
      };
    } catch (error) {
      if (error.response) {
        throw new ApiError(
          400,
          `API Key authentication failed: ${error.response.status}`,
        );
      }

      if (error.code === "ECONNABORTED") {
        throw new ApiError(408, "API request timed out");
      }

      throw new ApiError(400, "Unable to connect to the target API");
    }
  }

  if (authType === "session") {
    const { loginUrl, encryptedSecret, cookieName, usernameKey, passwordKey } =
      project;
    const decryptSecret = encryptedSecret.map((e) => cryptr.decrypt(e));

    const completeLoginUrl = buildSafeUrl(baseUrl, loginUrl);
    // You can now use completeLoginUrl to make a request and test the authentication
    const response = await axios.post(
      completeLoginUrl,
      { [usernameKey]: decryptSecret[0], [passwordKey]: decryptSecret[1] },
      { timeout: 5000 }, // Set a timeout for the request
    );

    if (response.status !== 200) {
      throw new ApiError(
        400,
        "Authentication failed: Unable to login and retrieve session from the provided login URL",
      );
    }

    const cookies = response.headers["set-cookie"];
    if (!cookies || cookies.length === 0) {
      throw new ApiError(
        400,
        "Authentication failed: No session cookies found in the response",
      );
    }

    const sessionCookie = cookies.find((cookie) =>
      cookie.startsWith(`${cookieName}=`),
    );

    if (!sessionCookie) {
      throw new ApiError(400, "Specified session cookie not found");
    }

    const sessionToken = sessionCookie.split(";")[0];

    project.encryptedToken = cryptr.encrypt(sessionToken);
    await project.save();
    return {
      success: true,
      message: "Session authentication successful",
    };
  }
};

export const deleteProject = async (userId, projectId) => {
  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    throw new ApiError(400, "Invalid Project ID");
  }

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(400, "Invalid User ID");
  }

  const project = await Project.findOneAndDelete({
    _id: projectId,
    userId,
  });

  if (!project) {
    throw new ApiError(404, "Project not found or user unauthorized");
  }

  return {
    success: true,
    message: "Project deleted successfully",
  };
};
