import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import os from "node:os";
import path from "node:path";
import { getSignedCloudinaryDownloadUrl } from "../config/cloudinary.js";

const CACHE_DIR = path.join(os.tmpdir(), "job-application-portal-cache");
const httpsAgent = new https.Agent({ keepAlive: true });

const getContentTypeForName = (fileName) => {
  const ext = path.extname(fileName).toLowerCase();
  if (ext === ".txt") return "text/plain; charset=utf-8";
  return "application/pdf";
};

const getCachePathForLocation = (storedLocation, fileName) => {
  const ext = path.extname(fileName).toLowerCase() || ".pdf";
  const key = crypto.createHash("sha256").update(storedLocation).digest("hex");
  return path.join(CACHE_DIR, `${key}${ext}`);
};

/**
 * Saves an uploaded buffer into the temp cache directory so the first view is instant
 * even when Cloudinary is used for persistent storage.
 */
export const cacheDocumentBuffer = (storedLocation, buffer, originalName = "document.pdf") => {
  if (!storedLocation || !buffer) return;
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    const cachePath = getCachePathForLocation(storedLocation, originalName);
    fs.writeFile(cachePath, buffer, () => {});
  } catch {
    // Non-fatal: Cloudinary remains the source of truth if local cache write fails.
  }
};

const streamFromRemoteUrl = ({ url, res, storedLocation, fileName, contentType }, redirectsRemaining = 3) =>
  new Promise((resolve, reject) => {
    const isHttps = url.startsWith("https://");
    const client = isHttps ? https : http;
    const options = isHttps ? { agent: httpsAgent } : {};

    const req = client.get(url, options, (upstreamRes) => {
      const status = upstreamRes.statusCode || 0;
      if ([301, 302, 307, 308].includes(status) && upstreamRes.headers.location && redirectsRemaining > 0) {
        upstreamRes.resume();
        const nextUrl = new URL(upstreamRes.headers.location, url).href;
        streamFromRemoteUrl({ url: nextUrl, res, storedLocation, fileName, contentType }, redirectsRemaining - 1)
          .then(resolve, reject);
        return;
      }

      if (status < 200 || status >= 300) {
        upstreamRes.resume();
        if (!res.headersSent) {
          res.status(502).json({ message: "Could not retrieve document from cloud storage" });
        }
        resolve();
        return;
      }

      res.setHeader("Content-Type", contentType);
      res.setHeader("Content-Disposition", `inline; filename="${fileName}"`);
      if (upstreamRes.headers["content-length"]) {
        res.setHeader("Content-Length", upstreamRes.headers["content-length"]);
      }

      const chunks = [];
      upstreamRes.on("data", (chunk) => chunks.push(chunk));
      upstreamRes.on("end", () => {
        cacheDocumentBuffer(storedLocation, Buffer.concat(chunks), fileName);
        resolve();
      });
      upstreamRes.on("error", reject);

      // Pipe synchronously inside the 'response' callback so no data/end events are missed.
      upstreamRes.pipe(res);
    });

    req.setTimeout(15_000, () => {
      req.destroy(new Error("Upstream storage request timed out"));
    });
    req.on("error", reject);
  });

/**
 * Streams a stored document inline from local cache/disk or Cloudinary (via keep-alive https).
 */
export const streamStoredDocument = async ({ res, storedLocation, localBaseDir, fallbackName }) => {
  if (storedLocation.startsWith("http://") || storedLocation.startsWith("https://")) {
    const fileName = path.basename(new URL(storedLocation).pathname) || fallbackName;
    const contentType = getContentTypeForName(fileName);
    const cachePath = getCachePathForLocation(storedLocation, fileName);

    if (fs.existsSync(cachePath)) {
      res.setHeader("Content-Type", contentType);
      res.setHeader("Content-Disposition", `inline; filename="${fileName}"`);
      return res.sendFile(cachePath);
    }

    const downloadUrl = getSignedCloudinaryDownloadUrl(storedLocation) || storedLocation;
    return await streamFromRemoteUrl({ url: downloadUrl, res, storedLocation, fileName, contentType });
  }

  const fileName = path.basename(storedLocation);
  const localFilePath = path.resolve(localBaseDir, fileName);
  if (!fs.existsSync(localFilePath)) {
    return res.status(404).json({ message: "Document file not found on server" });
  }

  res.setHeader("Content-Type", getContentTypeForName(fileName));
  res.setHeader("Content-Disposition", `inline; filename="${fileName}"`);
  return res.sendFile(localFilePath);
};
