import express from "express";
import {
  register,
  Login,
  Logout,
  changeUserPassword,
} from "../controller/authController.js";

const authRouter = express.Router();

authRouter.post("/register", register);
authRouter.post("/login", Login);
authRouter.post("/logout", Logout);
authRouter.post("/change-password", changeUserPassword);

export default authRouter;
