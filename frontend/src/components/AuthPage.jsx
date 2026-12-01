import { useState } from "react";
import api from "../api.js";

const DEMO_CREDENTIALS = {
  email: "demo@jobportal.com",
  password: "Demo@1234"
};

function AuthPage({ onAuthenticated }) {
  const [isRegistering, setIsRegistering] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copiedField, setCopiedField] = useState("");

  const handleChange = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
  };

  const handleCopy = async (label, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      setTimeout(() => setCopiedField(""), 2000);
    } catch {
      setError("Could not copy to clipboard. You can select and copy the credentials manually.");
    }
  };

  const handleApplyDemoCredentials = () => {
    setIsRegistering(false);
    setMessage("Demo credentials filled in. Click Sign in to continue.");
    setError("");
    setForm({
      name: "",
      email: DEMO_CREDENTIALS.email,
      password: DEMO_CREDENTIALS.password
    });
  };

  const handleQuickDemoLogin = async () => {
    setIsRegistering(false);
    setMessage("");
    setError("");
    setForm({
      name: "",
      email: DEMO_CREDENTIALS.email,
      password: DEMO_CREDENTIALS.password
    });
    setBusy(true);

    try {
      const response = await api.post("/auth/login", DEMO_CREDENTIALS);
      onAuthenticated(response.data);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Demo login failed. Make sure the backend is running and seeded."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");
    setBusy(true);

    try {
      if (isRegistering) {
        const response = await api.post("/auth/register", form);
        setMessage(`${response.data.message}. You can now sign in.`);
        setIsRegistering(false);
        setForm({ name: "", email: form.email, password: "" });
      } else {
        const response = await api.post("/auth/login", {
          email: form.email,
          password: form.password
        });
        onAuthenticated(response.data);
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not reach the API. Check that the backend is running.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="brand auth-brand">
          <span className="brand-mark">JP</span>
          <span>Job Portal</span>
        </div>
        <p className="eyebrow">YOUR CAREER STARTS HERE</p>
        <h1>{isRegistering ? "Create your account" : "Welcome back"}</h1>
        <p className="muted">
          {isRegistering ? "Create an account to apply for open roles." : "Sign in to browse jobs and manage your applications."}
        </p>

        <div className="demo-box">
          <div className="demo-box-header">
            <p className="eyebrow">RECRUITER DEMO ACCESS</p>
            <span className="demo-tag">No signup needed</span>
          </div>
          <div className="demo-cred-row">
            <span>
              <strong>Email:</strong> <code>{DEMO_CREDENTIALS.email}</code>
            </span>
            <button
              type="button"
              className="text-button"
              onClick={() => handleCopy("email", DEMO_CREDENTIALS.email)}
            >
              {copiedField === "email" ? "Copied!" : "Copy"}
            </button>
          </div>
          <div className="demo-cred-row">
            <span>
              <strong>Password:</strong> <code>{DEMO_CREDENTIALS.password}</code>
            </span>
            <button
              type="button"
              className="text-button"
              onClick={() => handleCopy("password", DEMO_CREDENTIALS.password)}
            >
              {copiedField === "password" ? "Copied!" : "Copy"}
            </button>
          </div>
          <div className="demo-actions">
            <button
              type="button"
              className="button button-outline button-small"
              onClick={handleApplyDemoCredentials}
              disabled={busy}
            >
              Apply credentials
            </button>
            <button
              type="button"
              className="button button-primary button-small"
              onClick={handleQuickDemoLogin}
              disabled={busy}
            >
              {busy ? "Signing in..." : "Enter without signup"}
            </button>
          </div>
        </div>

        {message && <div className="notice success" role="status">{message}</div>}
        {error && <div className="notice error" role="alert">{error}</div>}

        <form className="form" onSubmit={handleSubmit}>
          {isRegistering && (
            <label>
              Full name
              <input name="name" value={form.name} onChange={handleChange} autoComplete="name" required />
            </label>
          )}
          <label>
            Email address
            <input name="email" type="email" value={form.email} onChange={handleChange} autoComplete="email" required />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              autoComplete={isRegistering ? "new-password" : "current-password"}
              minLength="6"
              required
            />
            {isRegistering && <span className="field-help">Use at least 6 characters.</span>}
          </label>
          <button className="button button-primary button-full" disabled={busy}>
            {busy ? "Please wait..." : isRegistering ? "Create account" : "Sign in"}
          </button>
        </form>

        <p className="auth-switch">
          {isRegistering ? "Already have an account?" : "New to the portal?"}{" "}
          <button
            className="text-button"
            onClick={() => {
              setIsRegistering(!isRegistering);
              setMessage("");
              setError("");
            }}
          >
            {isRegistering ? "Sign in" : "Create an account"}
          </button>
        </p>
      </section>
    </main>
  );
}

export default AuthPage;
