import { useEffect, useState } from "react";
import api from "../api.js";
import { openProtectedDocument } from "../utils/openProtectedDocument.js";

const getResumeDisplayName = (resumeLocation) => {
  if (!resumeLocation) return "";
  const rawName = resumeLocation.split("/").pop()?.split("?")[0] || "resume.pdf";
  return decodeURIComponent(rawName).replace(/^\d+(?:-\d+)?-/, "") || "resume.pdf";
};

function ResumeUpload({ currentResume, initialNotice = "", onUploaded }) {
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState(initialNotice);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState(false);
  const [showUploadForm, setShowUploadForm] = useState(!currentResume);

  useEffect(() => {
    setShowUploadForm(!currentResume);
  }, [currentResume]);

  useEffect(() => {
    if (initialNotice) {
      setMessage(initialNotice);
    }
  }, [initialNotice]);

  const handleViewResume = async () => {
    setError("");
    setOpening(true);
    try {
      await openProtectedDocument("/auth/resume", "application/pdf");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not open your uploaded resume.");
    } finally {
      setOpening(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");
    if (!file) {
      setError("Choose a PDF file first.");
      return;
    }

    const data = new FormData();
    data.append("resume", file);
    setBusy(true);

    try {
      const response = await api.post("/auth/upload-resume", data);
      onUploaded(response.data.resume);
      setMessage(response.data.message);
      setFile(null);
      setShowUploadForm(false);
      event.target.reset();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not upload your resume.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="content-card upload-card">
      <p className="eyebrow">YOUR PROFILE</p>
      <h2>{currentResume ? "Your resume" : "Upload your resume"}</h2>
      <p className="muted">
        {currentResume
          ? "Your PDF resume is saved and ready when you apply for jobs."
          : "Choose a PDF file up to 2 MB. You can replace your resume at any time."}
      </p>

      {currentResume && (
        <div className="current-resume">
          <span className="file-icon">PDF</span>
          <div className="current-resume-meta">
            <strong>Resume on file</strong>
            <span className="muted">{getResumeDisplayName(currentResume)}</span>
          </div>
          <div className="current-resume-actions">
            <button
              type="button"
              className="button button-primary button-small"
              onClick={handleViewResume}
              disabled={opening}
            >
              {opening ? "Opening..." : "View uploaded resume"}
            </button>
            <button
              type="button"
              className="button button-outline button-small"
              onClick={() => {
                setShowUploadForm((prev) => !prev);
                setError("");
              }}
            >
              {showUploadForm ? "Cancel" : "Replace resume"}
            </button>
          </div>
        </div>
      )}

      {message && <div className="notice success" role="status">{message}</div>}
      {error && <div className="notice error" role="alert">{error}</div>}

      {showUploadForm && (
        <form className="form upload-form" onSubmit={handleSubmit}>
          <label>
            {currentResume ? "Choose a new PDF file (max 2 MB)" : "Resume file"}
            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={(event) => setFile(event.target.files?.[0] || null)}
              required
            />
          </label>
          <button className="button button-primary" disabled={busy}>
            {busy ? "Uploading..." : currentResume ? "Save new PDF" : "Upload PDF"}
          </button>
        </form>
      )}
    </section>
  );
}

export default ResumeUpload;
