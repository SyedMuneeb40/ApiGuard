import {
  registerUser,
  loginUser,
  changePassword,
  getMe,
} from "../service/authService.js";
import asyncHandler from "../utils/asyncHandler.js";
import { sessionCreate, sessionDestroy } from "../utils/sessionHelper.js";

export const register = asyncHandler(async (req, res, next) => {
  const { username, email, password, repeatPassword } = req.body;
  if (!username || !email || !password || !repeatPassword) {
    res.status(400);
    throw new Error("All fields are required");
  }

  if (
    typeof username !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    typeof repeatPassword !== "string"
  ) {
    res.status(400);
    throw new Error("All fields must be strings/Characters");
  }
  const user = await registerUser({
    username,
    email,
    password,
    repeatPassword,
  });

  if (!user) {
    res.status(400);
    throw new Error("User registration failed");
  }

  return res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: user,
  });
});

export const Login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  if (typeof email !== "string" || typeof password !== "string") {
    res.status(400);
    throw new Error("Email and password must be Strings/Characters");
  }

  const user = await loginUser({ email, password });

  if (!user) {
    res.status(401);
    throw new Error("Invalid email or password");
  }

  await sessionCreate(req, user);

  return res.status(200).json({
    success: true,
    message: "User logged in successfully",
    data: user,
  });
});

export const Logout = asyncHandler(async (req, res, next) => {
  await sessionDestroy(req);
  res.clearCookie("sid", {
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  });

  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
});

export const changeUserPassword = asyncHandler(async (req, res, next) => {
  const { email, oldPassword, newPassword } = req.body;

  if (
    typeof email !== "string" ||
    typeof oldPassword !== "string" ||
    typeof newPassword !== "string"
  ) {
    res.status(400);
    throw new Error(
      "Email, current password and new password must be Strings/Characters",
    );
  }

  const isPasswordChanged = await changePassword({
    email,
    oldpass: oldPassword,
    newpass: newPassword,
  });

  if (!isPasswordChanged) {
    res.status(400);
    throw new Error("Password change failed");
  }

  return res.status(200).json({
    success: true,
    message: "Password changed successfully",
  });
});

export const getCurrentUser = asyncHandler(async (req, res, next) => {
  if (!req.session.userId) {
    res.status(401);
    throw new Error("User not authenticated");
  }

  const user = await getMe(req.session.userId);

  return res.status(200).json({
    success: true,
    message: "Current user retrieved successfully",
    data: user,
  });
});
