import mongoose from "mongoose";
import Project from "./project.js";

export const COMMON_API_KEY_HEADERS = [
  "x-api-key",
  "authorization",
  "x-auth-token",
  "api-key",
  "x-access-token",
  "x-api-token",
];

export const loginAuth = Project.discriminator(
  "login",
  new mongoose.Schema({
    loginUrl: {
      type: String,
      required: true,
      trim: true,
    },
    usernameKey: {
      type: String,
      required: true,
      trim: true,
    },
    passwordKey: {
      type: String,
      required: true,
      trim: true,
    },
    tokenPath: {
      type: String,
      required: true,
      trim: true,
    },
    encryptedSecret: {
      type: [String],
      required: true,
      trim: true,
    },
    encryptedToken: {
      type: String,
      required: false,
      trim: true,
    },
  }),
);

export const apiKey = Project.discriminator(
  "apiKey",
  new mongoose.Schema({
    headerName: {
      type: String,
      enum: {
        values: COMMON_API_KEY_HEADERS,
        message: "Header Name must be one of the common API key headers",
      },
      required: true,
      trim: true,
    },
    testApiUrl: {
      type: String,
      required: true,
      trim: true,
    },
    encryptedToken: {
      // Add this field for the API key token like jwt or api key from the user without login authentication
      type: String,
      required: true,
      trim: true,
    },
  }),
);

export const session = Project.discriminator(
  "session",
  new mongoose.Schema({
    loginUrl: {
      type: String,
      required: true,
      trim: true,
    },
    cookieName: {
      type: String,
      required: true,
      trim: true,
    },
    usernameKey: {
      type: String,
      required: true,
      trim: true,
    },
    passwordKey: {
      type: String,
      required: true,
      trim: true,
    },
    encryptedSecret: {
      type: [String],
      required: true,
      trim: true,
    },
    encryptedToken: {
      // Add this field for the session token/cookie
      type: String,
      required: false,
      trim: true,
    },
  }),
);
