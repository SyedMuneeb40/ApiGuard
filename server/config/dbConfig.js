import mongoose from "mongoose";

mongoose.set("strictQuery", true);

export const dbConnect = async () => {
  try {
    await mongoose.connect(process.env.MONGOURI);
    console.log("Connected to the database successfully");
  } catch (err) {
    console.error("Error connecting to the database:", err);
    throw err;
  }
};
