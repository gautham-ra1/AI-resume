import { useCallback, useEffect, useMemo, useState } from "react";
import api, { downloadResumeFile, extractErrorMessage } from "../api/client";
import AlertBanner from "../components/AlertBanner";

function AdminDashboard({ initialNotice }) {
  const [resumes, setResumes] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [loadingId, setLoadingId] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [activeSummary, setActiveSummary] = useState(null);
  const [notice, setNotice] = useState(initialNotice || null);

  const loadAllResumes = useCallback(async () => {
    setFetching(true);
    try {
      const response = await api.get("/resume/all");
      setResumes(response.data.resumes || []);
    } catch (error) {
      const text = await extractErrorMessage(error, "Unable to load student resumes.");
      setNotice({ type: "error", text });
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    loadAllResumes();
  }, [loadAllResumes]);

  const filteredResumes = useMemo(() => {
    const query = search.trim().toLowerCase();
    return resumes.filter((resume) => {
      const isEvaluated =
        resume.overallRating !== null && resume.overallRating !== undefined;

      if (statusFilter === "evaluated" && !isEvaluated) return false;
      if (statusFilter === "pending" && isEvaluated) return false;

      if (!query) return true;
      const haystack = [
        resume.user?.name,
        resume.user?.usn,
        resume.user?.email,
        resume.grade
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [resumes, search, statusFilter]);

  const handleDownload = async (resume) => {
    try {
      await downloadResumeFile(resume._id, resume.originalName);
    } catch (error) {
      const text = await extractErrorMessage(error, "Resume download failed.");
      setNotice({ type: "error", text });
    }
  };

  const handleGenerateSummary = async (resume) => {
    setLoadingId(resume._id);
    setNotice({ type: "info", text: `Generating AI summary for ${resume.user?.name || "student"}...` });

    try {
      const response = await api.post(`/resume/summary/${resume._id}`);
      const summaryText = response.data.summary;

      setResumes((prev) =>
        prev.map((item) =>
          item._id === resume._id ? { ...item, summary: summaryText } : item
        )
      );

      setActiveSummary({
        id: resume._id,
        studentName: resume.user?.name || "Student",
        usn: resume.user?.usn || "N/A",
        text: summaryText
      });
      setNotice({ type: "success", text: response.data.message });
    } catch (error) {
      const text = await extractErrorMessage(error, "AI summary generation failed.");
      setNotice({ type: "error", text });
    } finally {
      setLoadingId("");
    }
  };

  const handleViewSavedSummary = (resume) => {
    setActiveSummary({
      id: resume._id,
      studentName: resume.user?.name || "Student",
      usn: resume.user?.usn || "N/A",
      text: resume.summary
    });
  };

  return (
    <>
      <AlertBanner notice={notice} onDismiss={() => setNotice(null)} />

      <h1>Admin Dashboard</h1>
      <p className="subtitle">
        Review student resumes, AI evaluation scores, and generate executive summaries.
      </p>

      <section className="panel">
        <div className="panel-header-row">
          <h2>Student Resume Records ({filteredResumes.length})</h2>
          <button
            type="button"
            className="refresh-btn small-btn"
            onClick={loadAllResumes}
            disabled={fetching}
          >
            {fetching ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        <div className="filter-bar">
          <input
            type="search"
            placeholder="Search by student name, USN, email, or grade..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search student resumes"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by evaluation status"
          >
            <option value="all">All Resumes</option>
            <option value="evaluated">Evaluated Only</option>
            <option value="pending">Not Evaluated</option>
          </select>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Student Name</th>
                <th>USN</th>
                <th>Email</th>
                <th>Resume</th>
                <th>AI Rating</th>
                <th>Grade</th>
                <th>AI Summary</th>
              </tr>
            </thead>

            <tbody>
              {fetching ? (
                <tr>
                  <td colSpan="8">Loading student resumes...</td>
                </tr>
              ) : filteredResumes.length > 0 ? (
                filteredResumes.map((resume, index) => {
                  const isBusy = loadingId === resume._id;
                  const hasRating =
                    resume.overallRating !== null &&
                    resume.overallRating !== undefined;

                  return (
                    <tr key={resume._id}>
                      <td>{index + 1}</td>
                      <td>{resume.user?.name || "N/A"}</td>
                      <td>{resume.user?.usn || "N/A"}</td>
                      <td>{resume.user?.email || "N/A"}</td>
                      <td>
                        <button
                          type="button"
                          className="small-btn"
                          onClick={() => handleDownload(resume)}
                        >
                          Download
                        </button>
                      </td>
                      <td>
                        {hasRating ? `${resume.overallRating}/100` : "Pending"}
                      </td>
                      <td>{resume.grade || "N/A"}</td>
                      <td>
                        <div className="table-actions">
                          {resume.summary && (
                            <button
                              type="button"
                              className="small-btn secondary-btn"
                              onClick={() => handleViewSavedSummary(resume)}
                            >
                              View
                            </button>
                          )}
                          <button
                            type="button"
                            className="small-btn"
                            onClick={() => handleGenerateSummary(resume)}
                            disabled={Boolean(loadingId)}
                          >
                            {isBusy
                              ? "Generating..."
                              : resume.summary
                                ? "Regenerate"
                                : "Generate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="8">No matching student resumes found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {activeSummary && (
        <section className="panel">
          <div className="panel-header-row">
            <h2>
              AI Resume Summary — {activeSummary.studentName} ({activeSummary.usn})
            </h2>
            <button
              type="button"
              className="small-btn secondary-btn"
              onClick={() => setActiveSummary(null)}
            >
              Close
            </button>
          </div>
          <pre className="summary-text">{activeSummary.text}</pre>
        </section>
      )}
    </>
  );
}

export default AdminDashboard;
