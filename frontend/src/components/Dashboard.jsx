import { useEffect, useState } from "react";
import api from "../api.js";

function Dashboard({ hasResume, onResumeRequired }) {
  const [jobs, setJobs] = useState([]);
  const [appliedJobIds, setAppliedJobIds] = useState(() => new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showResumePopup, setShowResumePopup] = useState(false);

  const [activeJobId, setActiveJobId] = useState(null);
  const [coverMode, setCoverMode] = useState("text");
  const [coverLetterText, setCoverLetterText] = useState("");
  const [coverLetterFile, setCoverLetterFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [jobsResult, applicationsResult] = await Promise.allSettled([
          api.get("/jobs"),
          api.get("/applications/my-applications")
        ]);

        if (jobsResult.status === "fulfilled") {
          setJobs(jobsResult.value.data.jobs);
        } else {
          setError(jobsResult.reason.response?.data?.message || "Could not load jobs. Please try again.");
        }

        if (applicationsResult.status === "fulfilled") {
          const ids = new Set(
            applicationsResult.value.data.applications
              .map((application) => application.job?._id || application.job)
              .filter(Boolean)
          );
          setAppliedJobIds(ids);
        }
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const resetCoverForm = () => {
    setActiveJobId(null);
    setCoverMode("text");
    setCoverLetterText("");
    setCoverLetterFile(null);
  };

  const handleApplyClick = (jobId) => {
    setNotice("");
    setError("");

    if (!hasResume) {
      setShowResumePopup(true);
      return;
    }

    if (activeJobId === jobId) {
      resetCoverForm();
      return;
    }

    setActiveJobId(jobId);
    setCoverMode("text");
    setCoverLetterText("");
    setCoverLetterFile(null);
  };

  const submitApplication = async (event, jobId) => {
    event.preventDefault();
    setNotice("");
    setError("");

    if (coverMode === "file" && !coverLetterFile) {
      setError("Choose a PDF or TXT cover letter file, or switch to writing a short note.");
      return;
    }

    const payload = new FormData();
    if (coverMode === "text" && coverLetterText.trim()) {
      payload.append("coverLetterText", coverLetterText.trim());
    }
    if (coverMode === "file" && coverLetterFile) {
      payload.append("coverLetterFile", coverLetterFile);
    }

    setSubmitting(true);
    try {
      const response = await api.post(`/applications/${jobId}`, payload);
      setAppliedJobIds((prev) => new Set([...prev, jobId]));
      setNotice(response.data.message);
      resetCoverForm();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not submit your application.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <p className="muted">Loading open positions...</p>;

  return (
    <section>
      <div className="section-heading">
        <div>
          <p className="eyebrow">OPEN POSITIONS</p>
          <h2>Jobs worth a closer look</h2>
        </div>
        <span className="result-count">{jobs.length} opportunities</span>
      </div>

      {notice && <div className="notice success" role="status">{notice}</div>}
      {error && <div className="notice error" role="alert">{error}</div>}
      {jobs.length === 0 && !error && <div className="empty-state">No jobs are available right now.</div>}

      <div className="job-grid">
        {jobs.map((job) => {
          const isApplied = appliedJobIds.has(job._id);
          const isExpanded = activeJobId === job._id;

          return (
            <article className="job-card" key={job._id}>
              <div className="job-card-top">
                <div className="company-avatar">{job.company?.slice(0, 1).toUpperCase()}</div>
                <span className={`job-tag ${isApplied ? "job-tag-applied" : ""}`}>
                  {isApplied ? "Applied" : "Open"}
                </span>
              </div>
              <h3>{job.title}</h3>
              <p className="company-name">{job.company}</p>
              <div className="job-meta">
                <span>{job.location}</span>
                <span>{job.salary}</span>
              </div>
              <p className="job-description">{job.description}</p>

              {!isExpanded && (
                <button
                  className={`button ${isApplied ? "button-outline" : "button-primary"}`}
                  onClick={() => handleApplyClick(job._id)}
                  disabled={isApplied}
                >
                  {isApplied ? "Application submitted" : "Apply for this job"}
                </button>
              )}

              {isExpanded && (
                <form className="apply-section" onSubmit={(event) => submitApplication(event, job._id)}>
                  <p className="apply-section-title">Cover letter (optional)</p>
                  <p className="muted apply-section-help">
                    Introduce yourself briefly in text or attach a PDF/TXT cover letter.
                  </p>

                  <div className="cover-mode-switch" role="group" aria-label="Cover letter input method">
                    <button
                      type="button"
                      className={`button button-small ${coverMode === "text" ? "button-primary" : "button-outline"}`}
                      onClick={() => {
                        setCoverMode("text");
                        setCoverLetterFile(null);
                      }}
                    >
                      Write short note
                    </button>
                    <button
                      type="button"
                      className={`button button-small ${coverMode === "file" ? "button-primary" : "button-outline"}`}
                      onClick={() => {
                        setCoverMode("file");
                        setCoverLetterText("");
                      }}
                    >
                      Upload file
                    </button>
                  </div>

                  {coverMode === "text" ? (
                    <textarea
                      className="apply-textarea"
                      rows="3"
                      maxLength={2000}
                      placeholder="Tell the hiring team about yourself in short..."
                      value={coverLetterText}
                      onChange={(event) => setCoverLetterText(event.target.value)}
                    />
                  ) : (
                    <input
                      className="apply-file-input"
                      type="file"
                      accept=".pdf,.txt,application/pdf,text/plain"
                      onChange={(event) => setCoverLetterFile(event.target.files?.[0] || null)}
                    />
                  )}

                  <div className="apply-actions">
                    <button type="submit" className="button button-primary" disabled={submitting}>
                      {submitting ? "Submitting..." : "Submit Application"}
                    </button>
                    <button
                      type="button"
                      className="button button-outline"
                      onClick={resetCoverForm}
                      disabled={submitting}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </article>
          );
        })}
      </div>

      {showResumePopup && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="resume-required-title">
          <div className="modal-card">
            <p className="eyebrow">RESUME REQUIRED</p>
            <h3 id="resume-required-title">First you need to upload your resume</h3>
            <p className="muted">
              Please upload your PDF resume before applying for a job. Once uploaded, come back and click{" "}
              <strong>Apply for this job</strong> to add a short cover letter and submit your application.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="button button-primary"
                onClick={() => {
                  setShowResumePopup(false);
                  onResumeRequired();
                }}
              >
                Upload Resume Now
              </button>
              <button
                type="button"
                className="button button-outline"
                onClick={() => setShowResumePopup(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default Dashboard;
