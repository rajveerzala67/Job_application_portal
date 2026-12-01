import mongoose from "mongoose";

/**
 * Connect to MongoDB using MONGO_URI from environment variables.
 * Exits the process with a non-zero status if configuration or connection fails.
 */
export const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI?.trim();

  if (!mongoUri) {
    console.error("Database connection failed: MONGO_URI is not set in backend/.env");
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000
    });
    console.log(`MongoDB connected successfully (${conn.connection.host})`);

    mongoose.connection.on("disconnected", () => {
      console.error("MongoDB disconnected. Check your network or Atlas IP whitelist.");
    });
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};
