import { useEffect, useState } from "react";
import api from "./api.js";
import AuthPage from "./components/AuthPage.jsx";
import Dashboard from "./components/Dashboard.jsx";
import ResumeUpload from "./components/ResumeUpload.jsx";
import MyApplications from "./components/MyApplications.jsx";

const readStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
};

function App() {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [user, setUser] = useState(readStoredUser);
  const [activePage, setActivePage] = useState("jobs");
  const [resumePrompt, setResumePrompt] = useState("");

  const handleAuthenticated = (loginData) => {
    localStorage.setItem("token", loginData.token);
    localStorage.setItem("user", JSON.stringify(loginData.user));
    setToken(loginData.token);
    setUser(loginData.user);
    setResumePrompt("");
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken(null);
    setUser(null);
    setResumePrompt("");
  };

  useEffect(() => {
    if (!token) return;

    let cancelled = false;
    api
      .get("/auth/me")
      .then((response) => {
        if (cancelled) return;
        localStorage.setItem("user", JSON.stringify(response.data.user));
        setUser(response.data.user);
      })
      .catch((requestError) => {
        if (cancelled) return;
        if (requestError.response?.status === 401) {
          handleLogout();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  if (!token) {
    return <AuthPage onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a
          className="brand"
          href="#"
          onClick={(event) => {
            event.preventDefault();
            setActivePage("jobs");
            setResumePrompt("");
          }}
        >
          <span className="brand-mark">JP</span>
          <span>Job Portal</span>
        </a>
        <div className="account">
          <span>{user?.name ? `Hi, ${user.name}` : "Welcome"}</span>
          <button className="button button-outline button-small" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </header>

      <main className="page-container">
        <section className="welcome-panel">
          <p className="eyebrow">YOUR NEXT OPPORTUNITY</p>
          <h1>Find work that moves you forward.</h1>
          <p>Explore open roles, share your resume, and keep track of every application.</p>
        </section>

        <nav className="tabs" aria-label="Portal sections">
          <button
            className={activePage === "jobs" ? "tab active" : "tab"}
            onClick={() => {
              setActivePage("jobs");
              setResumePrompt("");
            }}
          >
            Browse jobs
          </button>
          <button
            className={activePage === "resume" ? "tab active" : "tab"}
            onClick={() => {
              setActivePage("resume");
              setResumePrompt("");
            }}
          >
            My resume
          </button>
          <button
            className={activePage === "applications" ? "tab active" : "tab"}
            onClick={() => {
              setActivePage("applications");
              setResumePrompt("");
            }}
          >
            My applications
          </button>
        </nav>

        {activePage === "jobs" && (
          <Dashboard
            hasResume={Boolean(user?.resume)}
            onResumeRequired={() => {
              setResumePrompt("Upload your PDF resume before applying for a job.");
              setActivePage("resume");
            }}
          />
        )}
        {activePage === "resume" && (
          <ResumeUpload
            currentResume={user?.resume}
            initialNotice={resumePrompt}
            onUploaded={(resume) => {
              const nextUser = { ...user, resume };
              localStorage.setItem("user", JSON.stringify(nextUser));
              setUser(nextUser);
              setResumePrompt("");
            }}
          />
        )}
        {activePage === "applications" && <MyApplications />}
      </main>
      <footer className="footer">A straightforward place to take your next career step.</footer>
    </div>
  );
}

export default App;
