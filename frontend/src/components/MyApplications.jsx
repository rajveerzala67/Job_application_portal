import { useEffect, useState } from "react";
import api from "../api.js";
import { openProtectedDocument } from "../utils/openProtectedDocument.js";

const getApplicationStatusDisplay = (status) => {
  if (!status || status === "Pending" || status === "Submitted") {
    return {
      label: "Application Submitted Successfully",
      className: "status-submitted"
    };
  }
  return {
    label: status,
    className: `status-${status.toLowerCase()}`
  };
};

function MyApplications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openingId, setOpeningId] = useState(null);

  useEffect(() => {
    const loadApplications = async () => {
      try {
        const response = await api.get("/applications/my-applications");
        setApplications(response.data.applications);
      } catch (requestError) {
        setError(requestError.response?.data?.message || "Could not load your applications.");
      } finally {
        setLoading(false);
      }
    };

    loadApplications();
  }, []);

  const handleViewCoverLetter = async (applicationId) => {
    setError("");
    setOpeningId(applicationId);
    try {
      await openProtectedDocument(`/applications/${applicationId}/cover-letter`, "application/pdf");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not open the cover letter file.");
    } finally {
      setOpeningId(null);
    }
  };

  if (loading) return <p className="muted">Loading your applications...</p>;

  return (
    <section>
      <div className="section-heading">
        <div>
          <p className="eyebrow">YOUR ACTIVITY</p>
          <h2>My applications</h2>
        </div>
        <span className="result-count">{applications.length} submitted</span>
      </div>

      {error && <div className="notice error" role="alert">{error}</div>}
      {!error && applications.length === 0 && (
        <div className="empty-state">
          <h3>No applications yet</h3>
          <p>When you apply for a role, it will appear here with confirmation.</p>
        </div>
      )}
      <div className="application-list">
        {applications.map((application) => {
          const statusBadge = getApplicationStatusDisplay(application.status);

          return (
            <article className="application-card" key={application._id}>
              <div className="company-avatar">{application.job?.company?.slice(0, 1).toUpperCase() || "J"}</div>
              <div className="application-info">
                <h3>{application.job?.title || "Job no longer available"}</h3>
                <p>
                  {application.job?.company || "Company"} · {application.job?.location || "Location unavailable"}
                </p>
                {application.coverLetterText && (
                  <p className="application-note">Cover note: {application.coverLetterText}</p>
                )}
                <div className="application-footer">
                  <span className="applied-date">
                    Applied {new Date(application.createdAt).toLocaleDateString()}
                  </span>
                  {application.coverLetterFile && (
                    <button
                      type="button"
                      className="text-button application-file-link"
                      onClick={() => handleViewCoverLetter(application._id)}
                      disabled={openingId === application._id}
                    >
                      {openingId === application._id ? "Opening cover letter..." : "View cover letter"}
                    </button>
                  )}
                </div>
              </div>
              <span className={`status-badge ${statusBadge.className}`}>{statusBadge.label}</span>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default MyApplications;
