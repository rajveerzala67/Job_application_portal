import path from "node:path";
import { v2 as cloudinary } from "cloudinary";

let configured = false;

/**
 * Returns true when all required Cloudinary credentials are set.
 */
export const isCloudinaryConfigured = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
      process.env.CLOUDINARY_API_KEY?.trim() &&
      process.env.CLOUDINARY_API_SECRET?.trim()
  );

/**
 * Configures Cloudinary lazily when all three credentials are present.
 */
const ensureCloudinaryConfigured = () => {
  if (configured) return;
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
    api_key: process.env.CLOUDINARY_API_KEY.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET.trim()
  });
  configured = true;
};

/**
 * Uploads an in-memory file buffer to Cloudinary under the specified folder.
 */
export const uploadBufferToCloudinary = (buffer, originalName, folder = "job-application-portal/resumes") => {
  ensureCloudinaryConfigured();

  const ext = path.extname(originalName).toLowerCase() || ".pdf";
  const safeBaseName = path
    .basename(originalName, ext)
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 60);

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "raw",
        public_id: `${Date.now()}-${safeBaseName || "document"}${ext}`
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      }
    );

    stream.end(buffer);
  });
};

/**
 * Backward-compatible alias for uploading PDF resume buffers to Cloudinary.
 */
export const uploadPdfBufferToCloudinary = (buffer, originalName) =>
  uploadBufferToCloudinary(buffer, originalName, "job-application-portal/resumes");

/**
 * Extracts the Cloudinary public_id from a stored raw upload URL.
 */
export const extractCloudinaryPublicId = (fileUrl) => {
  try {
    const parsed = new URL(fileUrl);
    const marker = "/raw/upload/";
    const markerIndex = parsed.pathname.indexOf(marker);
    if (markerIndex === -1) return null;

    const afterUpload = parsed.pathname.slice(markerIndex + marker.length);
    const withoutVersion = afterUpload.replace(/^v\d+\//, "");
    return decodeURIComponent(withoutVersion);
  } catch {
    return null;
  }
};

/**
 * Generates a short-lived signed Cloudinary API download URL so raw documents render
 * even when public CDN PDF delivery is disabled on the Cloudinary account.
 */
export const getSignedCloudinaryDownloadUrl = (fileUrl) => {
  if (!isCloudinaryConfigured()) return null;
  const publicId = extractCloudinaryPublicId(fileUrl);
  if (!publicId) return null;

  ensureCloudinaryConfigured();
  return cloudinary.utils.private_download_url(publicId, "", {
    resource_type: "raw",
    type: "upload",
    attachment: false
  });
};
