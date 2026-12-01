import mongoose from "mongoose";
import { isCloudinaryConfigured, uploadBufferToCloudinary } from "../config/cloudinary.js";
import { COVER_LETTER_UPLOAD_DIR } from "../middlewares/uploadMiddleware.js";
import Application from "../models/Application.js";
import Job from "../models/Job.js";
import { streamStoredDocument, cacheDocumentBuffer } from "../utils/streamStoredDocument.js";

/**
 * Creates a job application for the authenticated user with optional cover letter text or file.
 */
export const applyForJob = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    if (!mongoose.isValidObjectId(jobId)) {
      return res.status(400).json({ message: "Invalid job ID" });
    }

    if (!req.user.resume) {
      return res.status(400).json({ message: "Upload your PDF resume before applying" });
    }

    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    const existingApplication = await Application.findOne({
      applicant: req.user._id,
      job: jobId
    });
    if (existingApplication) {
      return res.status(409).json({ message: "You have already applied for this job" });
    }

    const coverLetterText = req.body?.coverLetterText?.trim() || "";
    let coverLetterFile = "";

    if (req.file) {
      if (isCloudinaryConfigured()) {
        coverLetterFile = await uploadBufferToCloudinary(
          req.file.buffer,
          req.file.originalname,
          "job-application-portal/cover-letters"
        );
        cacheDocumentBuffer(coverLetterFile, req.file.buffer, req.file.originalname);
      } else {
        coverLetterFile = `/uploads/cover-letters/${req.file.filename}`;
      }
    }

    const application = await Application.create({
      applicant: req.user._id,
      job: jobId,
      coverLetterText,
      coverLetterFile,
      status: "Submitted"
    });

    return res.status(201).json({
      message: "Application submitted successfully",
      application
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Returns all applications submitted by the authenticated user with populated job details.
 */
export const getMyApplications = async (req, res, next) => {
  try {
    const applications = await Application.find({ applicant: req.user._id })
      .populate("job", "title company location description salary")
      .sort({ createdAt: -1 });

    return res.status(200).json({ applications });
  } catch (error) {
    return next(error);
  }
};

/**
 * Streams an application's uploaded cover letter file for its owner.
 */
export const viewCoverLetter = async (req, res, next) => {
  try {
    const { applicationId } = req.params;
    if (!mongoose.isValidObjectId(applicationId)) {
      return res.status(400).json({ message: "Invalid application ID" });
    }

    const application = await Application.findOne({
      _id: applicationId,
      applicant: req.user._id
    });
    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    if (!application.coverLetterFile) {
      return res.status(404).json({ message: "No cover letter file was uploaded for this application" });
    }

    return await streamStoredDocument({
      res,
      storedLocation: application.coverLetterFile,
      localBaseDir: COVER_LETTER_UPLOAD_DIR,
      fallbackName: "cover-letter.pdf"
    });
  } catch (error) {
    return next(error);
  }
};
