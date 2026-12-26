import express from "express";
import {
  register,
  Login,
  Logout,
  changeUserPassword,
  getCurrentUser,
} from "../controller/authController.js";
import {
  loginRateLimiter,
  passwordChangeRateLimiter,
  registrationRateLimiter,
} from "../middleware/rateLimiters.js";

const authRouter = express.Router();

authRouter.post("/register", registrationRateLimiter, register);
authRouter.post("/login", loginRateLimiter, Login);
authRouter.post("/logout", Logout);
authRouter.post(
  "/change-password",
  passwordChangeRateLimiter,
  changeUserPassword,
);
authRouter.get("/me", getCurrentUser);

export default authRouter;
