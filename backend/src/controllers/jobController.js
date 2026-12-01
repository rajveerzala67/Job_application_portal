import mongoose from "mongoose";
import Job from "../models/Job.js";

/**
 * Lists all available jobs sorted from newest to oldest.
 */
export const getJobs = async (_req, res, next) => {
  try {
    const jobs = await Job.find().sort({ createdAt: -1 });
    return res.status(200).json({ jobs });
  } catch (error) {
    return next(error);
  }
};

/**
 * Retrieves a single job by its MongoDB ObjectId.
 */
export const getJobById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid job ID" });
    }

    const job = await Job.findById(id);
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    return res.status(200).json({ job });
  } catch (error) {
    return next(error);
  }
};
