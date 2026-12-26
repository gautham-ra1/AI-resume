import { useState } from "react";
import api, { extractErrorMessage } from "../api/client";
import AlertBanner from "../components/AlertBanner";

function RegisterPage({ onAuthSuccess, onGoLogin, onBack }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [usn, setUsn] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (password.length < 6) {
      setNotice({
        type: "error",
        text: "Password must be at least 6 characters long."
      });
      return;
    }

    setLoading(true);
    setNotice(null);

    try {
      const response = await api.post("/auth/register", {
        name: name.trim(),
        email: email.trim(),
        usn: usn.trim(),
        password
      });
      onAuthSuccess(
        response.data.token,
        response.data.user,
        "Registration successful!"
      );
    } catch (error) {
      const text = await extractErrorMessage(error, "Registration failed.");
      setNotice({ type: "error", text });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-container">
      <section className="auth-card">
        <h1>Student Registration</h1>
        <p className="subtitle">Create your student account.</p>

        <AlertBanner notice={notice} onDismiss={() => setNotice(null)} />

        <form onSubmit={handleSubmit}>
          <label htmlFor="reg-name">Full Name</label>
          <input
            id="reg-name"
            type="text"
            autoComplete="name"
            placeholder="Enter full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <label htmlFor="reg-email">Email</label>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label htmlFor="reg-usn">USN</label>
          <input
            id="reg-usn"
            type="text"
            placeholder="e.g. 1MS21CS001"
            value={usn}
            onChange={(e) => setUsn(e.target.value)}
            required
          />

          <label htmlFor="reg-password">Password</label>
          <input
            id="reg-password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 6 characters"
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? "Registering..." : "Register"}
          </button>
        </form>

        <p className="switch-text">
          Already registered?{" "}
          <button type="button" className="link-btn" onClick={onGoLogin}>
            Login here
          </button>
        </p>

        <p className="switch-text">
          <button type="button" className="link-btn" onClick={onBack}>
            Back to Home
          </button>
        </p>
      </section>
    </main>
  );
}

export default RegisterPage;
