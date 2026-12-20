import User from "../collection/user.js";
import ApiError from "../utils/ApiError.js";
import bcrypt from "bcrypt";
import mongoose from "mongoose";

async function hashedPassword(password) {
  const salt = 10;
  const hashedPassword = await bcrypt.hash(password, salt);
  return hashedPassword;
}

export default function dataValidation(data) {
  if (data === undefined || data === null || data === "") {
    throw new ApiError(400, `${data} is required`);
  }
}

export const registerUser = async ({
  username,
  email,
  password,
  repeatPassword,
}) => {
  dataValidation(username);
  dataValidation(email);
  dataValidation(password);
  dataValidation(repeatPassword);

  if (password !== repeatPassword) {
    throw new ApiError(401, "Passwords do not match");
  }

  let user = await User.findOne({ username, email });

  if (user) {
    throw new ApiError(400, "User already exists");
  }

  const hashedPasswordValue = await hashedPassword(password);

  user = await User.create({ username, email, password: hashedPasswordValue });

  return user;
};

export const loginUser = async ({ email, password }) => {
  dataValidation(email);
  dataValidation(password);

  const user = await User.findOne({ email });

  if (!user) {
    throw new ApiError(401, "Wrong Credentials");
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw new ApiError(401, "Wrong Credentials");
  }

  return user;
};

export const changePassword = async ({ email, oldpass, newpass }) => {
  dataValidation(email);
  dataValidation(oldpass);
  dataValidation(newpass);

  const user = await User.findOne({ email });

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const isOldPasswordValid = await bcrypt.compare(oldpass, user.password);

  if (!isOldPasswordValid) {
    throw new ApiError(401, "Current password is incorrect");
  }

  const hashedNewPassword = await hashedPassword(newpass);

  user.password = hashedNewPassword;
  await user.save();
  return true;
};

export const getMe = async (userId) => {
  if (userId === undefined || userId === null || userId === "") {
    throw new ApiError(400, "User ID is required");
  }

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(400, "Invalid User ID");
  }

  const user = await User.findById(userId).select("-password"); // Exclude password from the result

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  return user;
};
