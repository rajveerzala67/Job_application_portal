import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { isCloudinaryConfigured, uploadPdfBufferToCloudinary } from "../config/cloudinary.js";
import { RESUME_UPLOAD_DIR } from "../middlewares/uploadMiddleware.js";
import { streamStoredDocument, cacheDocumentBuffer } from "../utils/streamStoredDocument.js";

/**
 * Registers a new user account with a bcrypt-hashed password.
 */
export const register = async (req, res, next) => {
  try {
    const name = req.body.name?.trim();
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, and password are required" });
    }

    if (typeof password !== "string" || password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: "Email is already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      password: hashedPassword
    });

    return res.status(201).json({
      message: "Registration successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Authenticates a user and returns a signed JWT with expiration.
 */
export const login = async (req, res, next) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const jwtSecret = process.env.JWT_SECRET?.trim();
    if (!jwtSecret) {
      return res.status(500).json({ message: "Server authentication is not configured" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const passwordMatches = await bcrypt.compare(password, user.password);
    if (!passwordMatches) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = jwt.sign({ userId: user._id }, jwtSecret, { expiresIn: "7d" });

    return res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        resume: user.resume
      }
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Returns the currently authenticated user profile without the password.
 */
export const getCurrentUser = (req, res) => {
  return res.status(200).json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      resume: req.user.resume
    }
  });
};

/**
 * Saves the uploaded PDF resume path (local) or Cloudinary URL (production) in MongoDB.
 */
export const uploadResume = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Please select a PDF resume file" });
    }

    let resumeLocation;
    if (isCloudinaryConfigured()) {
      resumeLocation = await uploadPdfBufferToCloudinary(req.file.buffer, req.file.originalname);
      cacheDocumentBuffer(resumeLocation, req.file.buffer, req.file.originalname);
    } else {
      resumeLocation = `/uploads/resumes/${req.file.filename}`;
    }

    req.user.resume = resumeLocation;
    await req.user.save();

    return res.status(200).json({
      message: "Resume uploaded successfully",
      resume: resumeLocation
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Streams the authenticated user's PDF resume inline from Cloudinary or local disk.
 */
export const viewResume = async (req, res, next) => {
  try {
    if (!req.user.resume) {
      return res.status(404).json({ message: "No resume uploaded yet" });
    }

    return await streamStoredDocument({
      res,
      storedLocation: req.user.resume,
      localBaseDir: RESUME_UPLOAD_DIR,
      fallbackName: "resume.pdf"
    });
  } catch (error) {
    return next(error);
  }
};
