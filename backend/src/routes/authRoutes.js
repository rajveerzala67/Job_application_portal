import { Router } from "express";
import {
  getCurrentUser,
  login,
  register,
  uploadResume,
  viewResume
} from "../controllers/authController.js";
import { authenticate } from "../middlewares/authMiddleware.js";
import { uploadResumeFile } from "../middlewares/uploadMiddleware.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", authenticate, getCurrentUser);
router.get("/resume", authenticate, viewResume);
router.post("/upload-resume", authenticate, uploadResumeFile, uploadResume);

export default router;
