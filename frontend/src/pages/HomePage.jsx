function HomePage({ onSelectRole }) {
  return (
    <main className="auth-container">
      <section className="auth-card">
        <h1>AI Resume Builder</h1>
        <p className="subtitle">
          Smart Resume Evaluation &amp; Management System
        </p>

        <div className="role-buttons">
          <button type="button" onClick={() => onSelectRole("user")}>
            Student Entry
          </button>

          <button
            type="button"
            className="admin-entry"
            onClick={() => onSelectRole("admin")}
          >
            Admin Entry
          </button>
        </div>

        <p className="hint center-text">
          Select your portal to upload, evaluate, or review resumes.
        </p>
      </section>
    </main>
  );
}

export default HomePage;
