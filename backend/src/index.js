import "dotenv/config";
import app from "./app.js";
import { isCloudinaryConfigured } from "./config/cloudinary.js";
import { connectDB } from "./config/db.js";

const PORT = Number(process.env.PORT) || 8000;

const startServer = async () => {
  if (!process.env.JWT_SECRET?.trim()) {
    console.error("Startup failed: JWT_SECRET is not set in backend/.env");
    process.exit(1);
  }

  await connectDB();

  app.listen(PORT, () => {
    const storageMode = isCloudinaryConfigured()
      ? "Cloudinary (persistent production storage)"
      : "Local disk (backend/uploads/resumes)";
    console.log(`Server listening on port ${PORT}`);
    console.log(`Resume storage mode: ${storageMode}`);
  });
};

startServer();
