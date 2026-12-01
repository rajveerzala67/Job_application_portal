import mongoose from "mongoose";

const applicationSchema = new mongoose.Schema(
  {
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      required: true
    },
    coverLetterText: {
      type: String,
      trim: true,
      maxlength: [2000, "Cover letter note cannot exceed 2000 characters"],
      default: ""
    },
    coverLetterFile: {
      type: String,
      default: ""
    },
    status: {
      type: String,
      enum: ["Submitted", "Pending", "Reviewed", "Accepted", "Rejected"],
      default: "Submitted"
    }
  },
  { timestamps: true }
);

applicationSchema.index({ applicant: 1, job: 1 }, { unique: true });

const Application = mongoose.model("Application", applicationSchema);

export default Application;
