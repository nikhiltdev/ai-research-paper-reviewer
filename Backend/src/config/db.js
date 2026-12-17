import mongoose from "mongoose";

export async function connectionDB() {
  try {
    await mongoose.connect(process.env.MONGO_URL);
    console.log("MongoDB connection established.");
  } catch (error) {
    console.error("MongoDB connection failed:", error.name || "Error", error.code);
    throw new Error("MongoDB connection failed");
  }
}