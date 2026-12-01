import { Router } from "express";
import {
  applyForJob,
  getMyApplications,
  viewCoverLetter
} from "../controllers/applicationController.js";
import { authenticate } from "../middlewares/authMiddleware.js";
import { uploadCoverLetterFile } from "../middlewares/uploadMiddleware.js";

const router = Router();

router.get("/my-applications", authenticate, getMyApplications);
router.get("/:applicationId/cover-letter", authenticate, viewCoverLetter);
router.post("/:jobId", authenticate, uploadCoverLetterFile, applyForJob);

export default router;
