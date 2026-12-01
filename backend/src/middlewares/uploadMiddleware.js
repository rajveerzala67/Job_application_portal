import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import multer from "multer";
import { isCloudinaryConfigured } from "../config/cloudinary.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_ROOT_DIR = path.resolve(__dirname, "..", "..", "uploads");
export const RESUME_UPLOAD_DIR = path.join(UPLOADS_ROOT_DIR, "resumes");
export const COVER_LETTER_UPLOAD_DIR = path.join(UPLOADS_ROOT_DIR, "cover-letters");

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB

const createFileFilter = (allowedTypes, errorMessage) => (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const isAllowed = allowedTypes.some(
    ({ mime, extension }) => file.mimetype === mime && ext === extension
  );

  if (!isAllowed) {
    const error = new Error(errorMessage);
    error.statusCode = 400;
    return cb(error);
  }

  return cb(null, true);
};

const createDiskStorage = (targetDir) => {
  fs.mkdirSync(targetDir, { recursive: true });
  return multer.diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdirSync(targetDir, { recursive: true });
      cb(null, targetDir);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || ".pdf";
      const safeBase = path
        .basename(file.originalname, ext)
        .replace(/[^a-zA-Z0-9_-]/g, "_")
        .slice(0, 50);
      const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      cb(null, `${uniqueSuffix}-${safeBase || "document"}${ext}`);
    }
  });
};

const createLazySingleUploader = ({ fieldName, targetDir, allowedTypes, errorMessage }) => {
  let diskUpload = null;
  let memoryUpload = null;
  const fileFilter = createFileFilter(allowedTypes, errorMessage);

  return (req, res, next) => {
    if (isCloudinaryConfigured()) {
      if (!memoryUpload) {
        memoryUpload = multer({
          storage: multer.memoryStorage(),
          fileFilter,
          limits: { fileSize: MAX_UPLOAD_BYTES }
        });
      }
      return memoryUpload.single(fieldName)(req, res, next);
    }

    if (!diskUpload) {
      diskUpload = multer({
        storage: createDiskStorage(targetDir),
        fileFilter,
        limits: { fileSize: MAX_UPLOAD_BYTES }
      });
    }
    return diskUpload.single(fieldName)(req, res, next);
  };
};

/**
 * Handles single PDF resume upload (field name: "resume", max 2 MB).
 */
export const uploadResumeFile = createLazySingleUploader({
  fieldName: "resume",
  targetDir: RESUME_UPLOAD_DIR,
  allowedTypes: [{ mime: "application/pdf", extension: ".pdf" }],
  errorMessage: "Only PDF files are allowed"
});

/**
 * Handles optional cover letter file upload (PDF or TXT, field name: "coverLetterFile", max 2 MB).
 */
export const uploadCoverLetterFile = createLazySingleUploader({
  fieldName: "coverLetterFile",
  targetDir: COVER_LETTER_UPLOAD_DIR,
  allowedTypes: [
    { mime: "application/pdf", extension: ".pdf" },
    { mime: "text/plain", extension: ".txt" }
  ],
  errorMessage: "Cover letter file must be a PDF or TXT document"
});
