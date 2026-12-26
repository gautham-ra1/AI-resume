const CATEGORIES = [
  { key: "technicalSkillsRating", label: "Technical Skills" },
  { key: "educationRating", label: "Education" },
  { key: "projectsRating", label: "Projects" },
  { key: "experienceRating", label: "Work Experience" },
  { key: "presentationRating", label: "Presentation" }
];

function scoreTone(score) {
  if (score >= 80) return "high";
  if (score >= 60) return "medium";
  return "low";
}

function EvaluationList({ title, items }) {
  return (
    <div className="eval-section">
      <h3>{title}</h3>
      {items && items.length > 0 ? (
        <ul className="eval-list">
          {items.map((item, idx) => (
            <li key={`${title}-${idx}`}>{item}</li>
          ))}
        </ul>
      ) : (
        <p className="muted">None listed.</p>
      )}
    </div>
  );
}

function StudentEvaluation({ resume, loading, onEvaluate }) {
  if (!resume) return null;

  const isEvaluated =
    resume.overallRating !== null && resume.overallRating !== undefined;

  if (!isEvaluated) {
    return (
      <section className="panel">
        <h2>Gemini AI Resume Evaluation</h2>
        <p className="muted">Your resume has not been evaluated yet.</p>
        <div className="action-row">
          <button
            type="button"
            onClick={() => onEvaluate(resume._id)}
            disabled={loading}
          >
            {loading ? "Evaluating..." : "Generate AI Rating"}
          </button>
        </div>
      </section>
    );
  }

  const tone = scoreTone(resume.overallRating);

  return (
    <section className="panel">
      <h2>Gemini AI Resume Evaluation</h2>

      <div className={`rating-card tone-${tone}`}>
        <div className="rating-score">{resume.overallRating}/100</div>
        <div className="rating-meta">
          <h3>Overall Resume Rating</h3>
          <p>
            Grade: <span className="grade-badge">{resume.grade || "N/A"}</span>
          </p>
        </div>
      </div>

      <div className="eval-section">
        <h3>Category-wise Ratings</h3>
        <div className="category-grid">
          {CATEGORIES.map(({ key, label }) => {
            const value = Number(resume[key] ?? 0);
            return (
              <div className="category-row" key={key}>
                <div className="category-header">
                  <span>{label}</span>
                  <strong>{value}/100</strong>
                </div>
                <div className="progress-track" aria-hidden="true">
                  <div
                    className={`progress-fill tone-${scoreTone(value)}`}
                    style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="eval-section">
        <h3>Candidate Overview</h3>
        <p>{resume.candidateOverview || "Not available."}</p>
      </div>

      <div className="eval-section">
        <h3>Technical Skills</h3>
        {resume.technicalSkills?.length > 0 ? (
          <div className="skill-chips">
            {resume.technicalSkills.map((skill, idx) => (
              <span className="skill-chip" key={`skill-${idx}`}>
                {skill}
              </span>
            ))}
          </div>
        ) : (
          <p className="muted">No technical skills detected.</p>
        )}
      </div>

      <div className="eval-two-col">
        <EvaluationList title="Strengths" items={resume.strengths} />
        <EvaluationList title="Weaknesses" items={resume.weaknesses} />
      </div>

      <div className="eval-two-col">
        <EvaluationList title="Missing Skills" items={resume.missingSkills} />
        <EvaluationList
          title="Improvement Suggestions"
          items={resume.improvementSuggestions}
        />
      </div>

      <div className="eval-section">
        <h3>Detailed Explanation</h3>
        <p>{resume.detailedExplanation || "Not available."}</p>
      </div>

      {resume.evaluatedAt && (
        <p className="hint">
          Evaluated on: {new Date(resume.evaluatedAt).toLocaleString()}
        </p>
      )}

      <div className="action-row">
        <button
          type="button"
          onClick={() => onEvaluate(resume._id)}
          disabled={loading}
        >
          {loading ? "Evaluating..." : "Re-evaluate Resume"}
        </button>
      </div>
    </section>
  );
}

export default StudentEvaluation;
