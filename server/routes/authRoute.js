import express from "express";
import {
  register,
  Login,
  Logout,
  changeUserPassword,
  getCurrentUser,
} from "../controller/authController.js";

const authRouter = express.Router();

authRouter.post("/register", register);
authRouter.post("/login", Login);
authRouter.post("/logout", Logout);
authRouter.post("/change-password", changeUserPassword);
authRouter.get("/me", getCurrentUser);

export default authRouter;
