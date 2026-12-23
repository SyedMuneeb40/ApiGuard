import mongoose from "mongoose";
import Monitor from "../collection/monitor.js";
import Project from "../collection/project.js";
import ApiError from "../utils/ApiError.js";
import Check from "../collection/check.js";
import { buildSafeUrl } from "../utils/urlBuilder.js";
import axios from "axios";
import Cryptr from "cryptr";
import { getJwtFromResponse } from "../utils/extractJwtFromResponse.js";
import { isMatched } from "../utils/matchResponses.js";

const cryptr = new Cryptr(process.env.CRYPTR_SECRET);
axios.defaults.timeout = 30000;
async function validateData(data) {
  if (!data || data === undefined || data === null) {
    throw new Error("Data is required");
  }
}

async function validateObjectId(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid ObjectId");
  }
  return new mongoose.Types.ObjectId(id);
}

function getValueByPath(obj, path) {
  if (!obj || !path) return undefined;
  return path.split(".").reduce((acc, key) => acc?.[key], obj);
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

async function sendLoginRequest({ url, headers = "", loginData }) {
  try {
    const payload = loginData;
    const response = await axios({
      method: "POST",
      url: url,
      headers: { "Content-Type": "application/json", ...headers },
      data: payload,
    });

    return response;
  } catch (error) {
    throw new ApiError(
      500,
      error.message + " Error occurred while sending request to " + url,
    );
  }
}

export const getAllMonitor = async ({ projectId, userId }) => {
  try {
    await validateData(projectId);
    await validateData(userId);
    const project = await verifyProjectUser({ projectId, userId });
    const monitors = await Monitor.find({ projectId: project._id });
    return monitors;
  } catch (error) {
    throw error instanceof ApiError ? error : new ApiError(500, error.message);
  }
};

export const addMonitor = async ({ data }) => {
  try {
    await validateData(data);
    const projectId = data?.projectId;
    const userId = data?.userId;
    const project = await verifyProjectUser({ projectId, userId });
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
    throw error instanceof ApiError ? error : new ApiError(500, error.message);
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
    throw error instanceof ApiError ? error : new ApiError(500, error.message);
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
    throw error instanceof ApiError ? error : new ApiError(500, error.message);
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
    monitor.isPaused = !monitor.isPaused;
    const updatedMonitor = await monitor.save();
    if (!updatedMonitor) {
      throw new ApiError(500, "Failed to update monitor");
    }
    return updatedMonitor;
  } catch (error) {
    throw error instanceof ApiError ? error : new ApiError(500, error.message);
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
    throw error instanceof ApiError ? error : new ApiError(500, error.message);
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
    throw error instanceof ApiError ? error : new ApiError(500, error.message);
  }
};

export const checkMonitor = async ({ monitorId, userId }) => {
  try {
    await validateData(monitorId);
    await validateData(userId);
    await validateObjectId(monitorId);
    await validateObjectId(userId);

    const monitor = await Monitor.findById(monitorId);
    if (!monitor) {
      throw new ApiError(404, "Monitor not found");
    }
    if (monitor.userId.toString() !== userId.toString()) {
      throw new ApiError(403, "Unauthorised access to this monitor");
    }
    // Perform the actual check on the monitor
    const project = await verifyProjectUser({
      projectId: monitor.projectId,
      userId,
    });
    if (!project) {
      throw new ApiError(404, "Project not found for this monitor");
    }

    const baseUrl = project.baseUrl || "";
    const completeMonitorUrl = buildSafeUrl(baseUrl, monitor.path || "");

    if (!completeMonitorUrl) {
      console.error("Failed to build complete monitor URL");
      console.error("Base URL:", baseUrl);
      console.error("Monitor Path:", monitor.path);
      console.error("Complete Monitor URL:", completeMonitorUrl);
      throw new ApiError(400, "Failed to build complete monitor URL");
    }

    if (monitor.isPaused) {
      monitor.state = "paused";
      await monitor.save();
      return monitor; // Exit early if the monitor is paused
    }
    monitor.state = "healthy";
    monitor.lastCheckedAt = new Date();
    if (monitor.useAuth && monitor.useAuth === true) {
      const auth = project.auth;

      if (!auth) {
        throw new ApiError(
          400,
          "Authentication details are missing for the project",
        );
      }
      if (auth === "login") {
        const loginToken = project.encryptedToken;
        if (!loginToken) {
          const baseUrl = project.baseUrl || "";
          const loginUrl = project.loginUrl || "";
          const completeLoginUrl = buildSafeUrl(baseUrl, loginUrl);

          if (!completeLoginUrl) {
            console.error("Failed to build complete login URL");
            console.error("Base URL:", baseUrl);
            console.error("Login URL:", loginUrl);
            console.error("Complete Login URL:", completeLoginUrl);
            throw new ApiError(400, "Failed to build complete login URL");
          }

          const loginData = {
            [project.usernameKey]:
              project.encryptedSecret[0] &&
              cryptr.decrypt(project.encryptedSecret[0]),
            [project.passwordKey]:
              project.encryptedSecret[1] &&
              cryptr.decrypt(project.encryptedSecret[1]),
          };

          if (
            !loginData[project.usernameKey] ||
            !loginData[project.passwordKey] ||
            loginData[project.usernameKey].trim() === "" ||
            loginData[project.passwordKey].trim() === ""
          ) {
            monitor.state = "failing";
            await monitor.save();
            console.error("Login credentials are missing for the project");
            console.error("Username Key:", project.usernameKey);
            console.error("Password Key:", project.passwordKey);
            console.error("Encrypted Secret:", project.encryptedSecret);
            throw new ApiError(
              400,
              "Login credentials are missing for the project",
            );
          }
          const loginResponse = await sendLoginRequest({
            url: completeLoginUrl,
            headers: auth.headers || "",
            loginData,
          }).catch(async (error) => {
            monitor.state = "failing";
            await monitor.save();
            throw error;
          });

          const token = await getJwtFromResponse(
            auth,
            project.tokenPath,
            loginResponse.data,
          );

          if (!loginResponse || !token) {
            monitor.state = "failing";
            await monitor.save();
            console.error("Login response is invalid or missing token");
            console.error("Login Response:", loginResponse);
            console.error("Token:", token);
            throw new ApiError(
              400,
              "Login response is invalid or missing token",
            );
          }

          // save token first in the project for future use
          const encryptedToken = cryptr.encrypt(token);
          project.encryptedToken = encryptedToken;
          const savedProject = await project.save();

          if (!savedProject) {
            throw new ApiError(500, "Failed to save token in the project");
          }
        }

        // Use the saved token for the monitor check
        const decryptedToken = cryptr.decrypt(project.encryptedToken);
        if (!decryptedToken) {
          throw new ApiError(
            500,
            "Failed to decrypt token for the monitor check",
          );
        }

        let headers = {
          "Content-Type": "application/json",
        };

        if (monitor.useAuth && monitor.useAuth === true) {
          headers["Authorization"] = `Bearer ${decryptedToken}`;
        }

        const startTime = Date.now();

        const response = await axios({
          method: monitor.method,
          url: completeMonitorUrl,
          headers: headers,
          data: monitor.body,
          validateStatus: function (status) {
            return true; // Accept all status codes for further processing
          },
        });

        if (response.status === 401 && monitor.expectedStatus !== 401) {
          project.encryptedToken = undefined;
          await project.save();
        }

        const responseInString = JSON.stringify(response.data);

        const endTime = Date.now();
        const responseTime = endTime - startTime;

        if (response.status !== monitor.expectedStatus) {
          monitor.state = "down";
          await monitor.save();
          // send alert for status code mismatch
          console.error(
            `Monitor check failed for ${completeMonitorUrl}. Expected status: ${monitor.expectedStatus}, Received status: ${response.status}`,
          );
          //send email alert to user
        }

        if (responseTime > monitor.maxResponseTime) {
          monitor.state = "down";
          await monitor.save();
          // send alert for response time exceeded
          console.error(
            `Monitor check failed for ${completeMonitorUrl}. Expected max response time: ${monitor.maxResponseTime}ms, Actual response time: ${responseTime}ms`,
          );
          //send email alert to user
        }

        if (isMatched(monitor.sampleResponse, responseInString) === false) {
          monitor.state = "down";
          await monitor.save();
          console.error(
            `Monitor check failed for ${completeMonitorUrl}. Response schema does not match the expected schema.`,
          );
          //send email alert to user
        }

        if (
          monitor.idPath &&
          monitor.idPath.trim() !== "" &&
          monitor.cleanUp &&
          monitor.cleanUp.method !== undefined &&
          monitor.cleanUp.method.trim() !== "" &&
          monitor.cleanUp.cleanUrl !== undefined &&
          monitor.cleanUp.cleanUrl.trim() !== ""
        ) {
          const idValue = getValueByPath(response.data, monitor.idPath);
          if (!idValue) {
            monitor.state = "down";
            await monitor.save();
            console.error(
              `Monitor check failed for ${completeMonitorUrl}. ID value not found at path: ${monitor.idPath}`,
            );
            throw new ApiError(
              400,
              `Monitor check failed for ${completeMonitorUrl}. ID value not found at path: ${monitor.idPath}`,
            );
          }

          const cleanUrl = monitor.cleanUp.cleanUrl.replace("{id}", idValue);
          const completeCleanUrl = buildSafeUrl(baseUrl, cleanUrl);

          if (!completeCleanUrl) {
            console.error("Failed to build complete clean URL");
            console.error("Base URL:", baseUrl);
            console.error("Clean URL:", cleanUrl);
            console.error("Complete Clean URL:", completeCleanUrl);
            throw new ApiError(400, "Failed to build complete clean URL");
          }

          const cleanResponse = await axios({
            method: monitor.cleanUp.method,
            url: completeCleanUrl,
            headers: headers,
            data: monitor.body,
            validateStatus: function (status) {
              return true; // Accept all status codes for further processing
            },
          });

          if (cleanResponse.status < 200 || cleanResponse.status >= 300) {
            monitor.state = "down";
            await monitor.save();
            //send alert for cleanup request failure and email alert to user and add a log in the monitor check history
            console.error(
              `Cleanup request failed for ${completeCleanUrl}. Received status: ${cleanResponse.status}`,
            );
            throw new ApiError(
              400,
              `Cleanup request failed for ${completeCleanUrl}. Received status: ${cleanResponse.status}`,
            );
          }

          console.log(`Cleanup request succeeded for ${completeCleanUrl}.`);

          monitor.lastCheckedAt = new Date();
          await monitor.save();
          // Add a log in the monitor check history
        }
      }
      if (auth === "apiKey") {
        const apiKeyToken = project.encryptedToken;
        if (!apiKeyToken) {
          throw new ApiError(400, "API Key token is missing for the project");
        }
        const headers = {
          "Content-Type": "application/json",
          [project.headerName]: cryptr.decrypt(apiKeyToken),
        };

        const startTime = Date.now();
        // Perform the API call

        const completeUrl = buildSafeUrl(baseUrl, monitor.path || "");
        if (!completeUrl) {
          console.error("Failed to build complete URL");
          console.log("Base URL:", baseUrl);
          console.log("Monitor Path:", monitor.path);
          console.log("Complete URL:", completeUrl);
          throw new ApiError(400, "Failed to build complete URL");
        }

        const resposne = await axios({
          method: monitor.method,
          url: completeUrl,
          headers: headers,
          data: monitor.body,
          validateStatus: function (status) {
            return true; // Accept all status codes for further processing
          },
        });

        const responseInString = JSON.stringify(resposne.data);

        const endTime = Date.now();

        const responseTime = endTime - startTime;

        if (resposne.status !== monitor.expectedStatus) {
          monitor.state = "down";
          await monitor.save();
          // send alert for status code mismatch
          console.error(
            `Monitor check failed for ${completeUrl}. Expected status: ${monitor.expectedStatus}, Received status: ${resposne.status}`,
          );
          //send email alert to user
        }

        if (responseTime > monitor.maxResponseTime) {
          monitor.state = "down";
          await monitor.save();
          // send alert for response time exceeded
          console.error(
            `Monitor check failed for ${completeUrl}. Expected max response time: ${monitor.maxResponseTime}ms, Actual response time: ${responseTime}ms`,
          );
          //send email alert to user
        }

        if (isMatched(monitor.sampleResponse, responseInString) === false) {
          monitor.state = "down";
          await monitor.save();
          console.error(
            `Monitor check failed for ${completeUrl}. Response schema does not match the expected schema.`,
          );
          //send email alert to user
        }

        if (
          monitor.idPath &&
          monitor.idPath.trim() !== "" &&
          monitor.cleanUp &&
          monitor.cleanUp.method !== undefined &&
          monitor.cleanUp.method.trim() !== "" &&
          monitor.cleanUp.cleanUrl !== undefined &&
          monitor.cleanUp.cleanUrl.trim() !== ""
        ) {
          const idValue = getValueByPath(resposne.data, monitor.idPath);
          if (!idValue) {
            monitor.state = "down";
            await monitor.save();
            console.error(
              `Monitor check failed for ${completeUrl}. ID value not found at path: ${monitor.idPath}`,
            );
            throw new ApiError(
              400,
              `Monitor check failed for ${completeUrl}. ID value not found at path: ${monitor.idPath}`,
            );
          }
          // Perform cleanup operation
          const cleanUrl = monitor.cleanUp.cleanUrl.replace("{id}", idValue);
          const completeCleanUrl = buildSafeUrl(baseUrl, cleanUrl);
          const cleanResponse = await axios({
            method: monitor.cleanUp.method,
            url: completeCleanUrl,
            headers: headers,
            data: monitor.body,
            validateStatus: function (status) {
              return true; // Accept all status codes for further processing
            },
          });

          if (cleanResponse.status < 200 || cleanResponse.status >= 300) {
            monitor.state = "down";
            await monitor.save();
            //send alert for cleanup request failure and email alert to user and add a log in the monitor check history
            console.error(
              `Cleanup request failed for ${completeCleanUrl}. Received status: ${cleanResponse.status}`,
            );
            throw new ApiError(
              400,
              `Cleanup request failed for ${completeCleanUrl}. Received status: ${cleanResponse.status}`,
            );
          }
          console.log(`Cleanup request succeeded for ${completeCleanUrl}.`);
          monitor.lastCheckedAt = new Date();
          await monitor.save();
          // Add a log in the monitor check history
        }
      }
      if (auth === "session") {
        // Handle session-based authentication
        const sessionToken = project.encryptedToken;
        if (!sessionToken) {
          const baseUrl = project.baseUrl || "";
          const loginUrl = project.loginUrl || "";
          const completeLoginUrl = buildSafeUrl(baseUrl, loginUrl);
          if (!completeLoginUrl) {
            console.error("Failed to build complete login URL");
            console.error("Base URL:", baseUrl);
            console.error("Login URL:", loginUrl);
            console.error("Complete Login URL:", completeLoginUrl);
            throw new ApiError(400, "Failed to build complete login URL");
          }

          const loginData = {
            [project.usernameKey]:
              project.encryptedSecret[0] &&
              cryptr.decrypt(project.encryptedSecret[0]),
            [project.passwordKey]:
              project.encryptedSecret[1] &&
              cryptr.decrypt(project.encryptedSecret[1]),
          };

          let headers = {
            "Content-Type": "application/json",
          };

          if (
            monitor.encryptedHeaders &&
            monitor.encryptedHeaders.trim() !== ""
          ) {
            const decryptedHeaders = cryptr.decrypt(monitor.encryptedHeaders);
            const jsonHeaders = JSON.parse(decryptedHeaders);
            headers = { ...headers, ...jsonHeaders };
          }
          // Perform login operation
          const response = await sendLoginRequest({
            url: completeLoginUrl,
            headers: headers,
            loginData,
          }).catch(async (error) => {
            monitor.state = "failing";
            await monitor.save();
            throw error;
          });

          const cookies = response.headers["set-cookie"];
          if (!cookies) {
            console.error(
              "Failed to retrieve session cookies from login response",
            );
            monitor.state = "failing";
            await monitor.save();
            throw new ApiError(
              400,
              "Failed to retrieve session cookies from login response",
            );
          }

          const sessionCookie = cookies.find((cookie) =>
            cookie.startsWith(`${project.cookieName}=`),
          );
          if (!sessionCookie) {
            console.error(
              `Session cookie with name ${project.cookieName} not found in login response`,
            );
            monitor.state = "failing";
            await monitor.save();
            throw new ApiError(
              400,
              `Session cookie with name ${project.cookieName} not found in login response`,
            );
          }
          const sessionToken = sessionCookie
            .split(";")[0]
            .split("=")
            .slice(1)
            .join("=");
          if (!sessionToken) {
            console.error("Failed to extract session token from cookie");
            monitor.state = "failing";
            await monitor.save();
            throw new ApiError(
              400,
              "Failed to extract session token from cookie",
            );
          }
          const encryptedToken = cryptr.encrypt(sessionToken);
          project.encryptedToken = encryptedToken;
          const savedProject = await project.save();
        }

        let headers = {
          "Content-Type": "application/json",
        };

        // Set the cookie in the headers
        headers["Cookie"] =
          `${project.cookieName}=${cryptr.decrypt(project.encryptedToken)}`;

        const startTime = Date.now();

        const response = await axios({
          method: monitor.method,
          url: completeMonitorUrl,
          headers: headers,
          data: monitor.body,
          validateStatus: () => true,
        });

        if (response.status === 401 && monitor.expectedStatus !== 401) {
          project.encryptedToken = undefined;
          await project.save();
        }

        const responseInString = JSON.stringify(response.data);

        const endTime = Date.now();
        const responseTime = endTime - startTime;

        if (response.status !== monitor.expectedStatus) {
          monitor.state = "down";
          await monitor.save();
          // send alert for status code mismatch
          console.error(
            `Monitor check failed for ${completeMonitorUrl}. Expected status: ${monitor.expectedStatus}, Received status: ${response.status}`,
          );
          //send email alert to user
          //create log in the monitor check history
        }

        if (isMatched(monitor.sampleResponse, responseInString) === false) {
          monitor.state = "down";
          await monitor.save();
          console.error(
            `Monitor check failed for ${completeMonitorUrl}. Response schema does not match the expected schema.`,
          );
          //send email alert to user
          //create log in the monitor check history
        }

        if (monitor.maxResponseTime && responseTime > monitor.maxResponseTime) {
          monitor.state = "down";
          await monitor.save();
          // send alert for response time exceeded
          console.error(
            `Monitor check failed for ${completeMonitorUrl}. Expected max response time: ${monitor.maxResponseTime}ms, Actual response time: ${responseTime}ms`,
          );
          //send email alert to user
          //create log in the monitor check history
        }

        //cleanup operation if idPath and cleanUp details are provided
        if (
          monitor.idPath &&
          monitor.idPath.trim() !== "" &&
          monitor.cleanUp &&
          monitor.cleanUp.method !== undefined &&
          monitor.cleanUp.method.trim() !== "" &&
          monitor.cleanUp.cleanUrl !== undefined &&
          monitor.cleanUp.cleanUrl.trim() !== ""
        ) {
          const idValue = getValueByPath(response.data, monitor.idPath);
          if (!idValue) {
            monitor.state = "down";
            await monitor.save();
            console.error(
              `Monitor check failed for ${completeMonitorUrl}. ID value not found at path: ${monitor.idPath}`,
            );
            throw new ApiError(
              400,
              `Monitor check failed for ${completeMonitorUrl}. ID value not found at path: ${monitor.idPath}`,
            );
          }

          // Perform cleanup operation
          const cleanUrl = monitor.cleanUp.cleanUrl.replace("{id}", idValue);
          const completeCleanUrl = buildSafeUrl(baseUrl, cleanUrl);

          const cleanResponse = await axios({
            method: monitor.cleanUp.method,
            url: completeCleanUrl,
            headers: headers,
            data: monitor.body,
            validateStatus: function (status) {
              return true;
            },
          });

          if (cleanResponse.status < 200 || cleanResponse.status >= 300) {
            monitor.state = "down";
            await monitor.save();
            console.error(
              `Cleanup request failed for ${completeCleanUrl}. Received status: ${cleanResponse.status}`,
            );
            throw new ApiError(
              400,
              `Cleanup request failed for ${completeCleanUrl}. Received status: ${cleanResponse.status}`,
            );
          }
          console.log(`Cleanup request succeeded for ${completeCleanUrl}.`);
        }

        monitor.lastCheckedAt = new Date();
        await monitor.save();
        //create log in the monitor check history
      }
      if (!["login", "apiKey", "session"].includes(auth)) {
        throw new ApiError(400, "Invalid authentication type");
      }
      await monitor.save();
      return monitor;
    }

    const header = {
      "Content-Type": "application/json",
    };

    const startTime = Date.now();

    const response = await axios({
      method: monitor.method,
      url: completeMonitorUrl,
      headers: header,
      data: monitor.body,
      validateStatus: function (status) {
        return true; // Accept all status codes for further processing
      },
    });

    const responseInString = JSON.stringify(response.data);

    const endTime = Date.now();
    const responseTime = endTime - startTime;

    if (monitor.expectedStatus && response.status !== monitor.expectedStatus) {
      monitor.state = "down";
      await monitor.save();
      // send alert for status code mismatch
    }

    if (responseTime > monitor.maxResponseTime) {
      monitor.state = "down";
      await monitor.save();
      // send alert for response time exceeded
    }

    if (isMatched(monitor.sampleResponse, responseInString) === false) {
      monitor.state = "down";
      await monitor.save();
      // send alert for response schema mismatch
    }

    monitor.lastCheckedAt = new Date();
    await monitor.save();
    return monitor;
    //create log in the monitor check history
  } catch (error) {
    if (error.isAxiosError) {
      await Monitor.findByIdAndUpdate(monitorId, {
        state: "down",
        lastCheckedAt: new Date(),
      });
    }
    throw error instanceof ApiError ? error : new ApiError(500, error.message);
  }
};
