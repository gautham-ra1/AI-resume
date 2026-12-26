import { useState } from "react";
import api, { extractErrorMessage } from "../api/client";
import AlertBanner from "../components/AlertBanner";

function LoginPage({ role, initialNotice, onAuthSuccess, onGoRegister, onBack }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(initialNotice || null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setNotice(null);

    try {
      const response = await api.post("/auth/login", {
        email: email.trim(),
        password,
        role
      });
      onAuthSuccess(response.data.token, response.data.user, "Login successful!");
    } catch (error) {
      const text = await extractErrorMessage(error, "Login failed.");
      setNotice({ type: "error", text });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-container">
      <section className="auth-card">
        <h1>{role === "admin" ? "Admin Login" : "Student Login"}</h1>
        <p className="subtitle">Enter your credentials to continue.</p>

        <AlertBanner notice={notice} onDismiss={() => setNotice(null)} />

        <form onSubmit={handleSubmit}>
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>

        {role === "user" && (
          <p className="switch-text">
            New student?{" "}
            <button type="button" className="link-btn" onClick={onGoRegister}>
              Register here
            </button>
          </p>
        )}

        <p className="switch-text">
          <button type="button" className="link-btn" onClick={onBack}>
            Back to Home
          </button>
        </p>
      </section>
    </main>
  );
}

export default LoginPage;
