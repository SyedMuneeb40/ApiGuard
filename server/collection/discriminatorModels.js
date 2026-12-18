import mongoose from "mongoose";
import Project from "./project.js";

export const loginAuth = Project.discriminator(
  "login",
  new mongoose.Schema({
    loginUrl: {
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
      type: String,
      required: true,
      trim: true,
    },
    encryptedToken: {
      type: String,
      required: true,
      trim: true,
    },
  }),
);

export const apiKey = Project.discriminator(
  "apiKey",
  new mongoose.Schema({
    headerName: {
      type: String,
      required: true,
      trim: true,
    },
    encryptedSecret: {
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
    encryptedSecret: {
      type: String,
      required: true,
      trim: true,
    },
    encryptedToken: {
      // Add this field for the session token/cookie
      type: String,
      required: true,
      trim: true,
    },
  }),
);
