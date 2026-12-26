import { useCallback, useEffect, useRef, useState } from "react";
import api, { downloadResumeFile, extractErrorMessage } from "../api/client";
import AlertBanner from "../components/AlertBanner";
import StudentEvaluation from "../components/StudentEvaluation";

const MAX_FILE_BYTES = 5 * 1024 * 1024;

function StudentDashboard({ initialNotice }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [myResume, setMyResume] = useState(null);
  const [fetching, setFetching] = useState(true);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(initialNotice || null);
  const fileInputRef = useRef(null);

  const loadMyResume = useCallback(async () => {
    try {
      const response = await api.get("/resume/my");
      const resume = response.data.resume || null;
      setMyResume(resume);
      return resume;
    } catch (error) {
      setMyResume(null);
      const text = await extractErrorMessage(error, "Unable to load your resume.");
      setNotice({ type: "error", text });
      return null;
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    loadMyResume();
  }, [loadMyResume]);

  const handleUpload = async (e) => {
    e.preventDefault();

    if (!selectedFile) {
      setNotice({ type: "error", text: "Please select a PDF file." });
      return;
    }

    if (
      selectedFile.type !== "application/pdf" ||
      !selectedFile.name.toLowerCase().endsWith(".pdf")
    ) {
      setNotice({ type: "error", text: "Only PDF files are allowed." });
      return;
    }

    if (selectedFile.size > MAX_FILE_BYTES) {
      setNotice({ type: "error", text: "PDF file must be 5 MB or smaller." });
      return;
    }

    const formData = new FormData();
    formData.append("resume", selectedFile);

    setLoading(true);
    setNotice({ type: "info", text: "Uploading resume..." });

    try {
      const uploadRes = await api.post("/resume/upload", formData);
      const uploaded = uploadRes.data.resume;

      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setMyResume(uploaded);
      setNotice({
        type: "info",
        text: "Resume uploaded. Gemini AI evaluation started. Please wait..."
      });

      const evalRes = await api.post(`/resume/evaluate/${uploaded._id}`);
      setMyResume(evalRes.data.resume || (await loadMyResume()));
      setNotice({
        type: "success",
        text: "Resume uploaded and Gemini AI evaluation completed!"
      });
    } catch (error) {
      const text = await extractErrorMessage(
        error,
        "Resume upload or AI evaluation failed."
      );
      setNotice({ type: "error", text });
    } finally {
      setLoading(false);
    }
  };

  const handleEvaluate = async (id) => {
    if (!id) return;
    setLoading(true);
    setNotice({ type: "info", text: "Gemini AI is evaluating your resume..." });

    try {
      const response = await api.post(`/resume/evaluate/${id}`);
      setMyResume(response.data.resume || (await loadMyResume()));
      setNotice({
        type: "success",
        text: "AI Resume Evaluation completed successfully!"
      });
    } catch (error) {
      const text = await extractErrorMessage(error, "AI evaluation failed.");
      setNotice({ type: "error", text });
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!myResume) return;
    try {
      await downloadResumeFile(myResume._id, myResume.originalName);
    } catch (error) {
      const text = await extractErrorMessage(error, "Resume download failed.");
      setNotice({ type: "error", text });
    }
  };

  const handleDelete = async () => {
    if (!myResume) return;
    setLoading(true);
    try {
      await api.delete(`/resume/${myResume._id}`);
      setMyResume(null);
      setNotice({ type: "success", text: "Resume deleted successfully." });
    } catch (error) {
      const text = await extractErrorMessage(error, "Failed to delete resume.");
      setNotice({ type: "error", text });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AlertBanner notice={notice} onDismiss={() => setNotice(null)} />

      <h1>Student Dashboard</h1>
      <p className="subtitle">Upload your PDF resume and get instant Gemini AI feedback.</p>

      <section className="panel">
        <h2>{myResume ? "Replace Resume" : "Upload Resume"}</h2>

        <form onSubmit={handleUpload}>
          <input
            ref={fileInputRef}
            id="resumeFile"
            type="file"
            accept=".pdf,application/pdf"
            aria-label="Select PDF resume"
            onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
          />

          <button type="submit" disabled={loading}>
            {loading ? "Please wait..." : myResume ? "Upload New Version" : "Upload Resume"}
          </button>
        </form>

        <p className="hint">PDF only. Maximum size: 5 MB. Uploading a new resume replaces your previous one.</p>
      </section>

      <section className="panel">
        <h2>My Resume</h2>

        {fetching ? (
          <p className="muted">Loading your resume...</p>
        ) : myResume ? (
          <div className="resume-details">
            <p>
              <strong>File:</strong> {myResume.originalName}
            </p>
            <p>
              <strong>Uploaded:</strong>{" "}
              {myResume.uploadedAt
                ? new Date(myResume.uploadedAt).toLocaleString()
                : "N/A"}
            </p>

            <div className="action-row">
              <button type="button" onClick={handleDownload} disabled={loading}>
                Download Resume
              </button>
              <button
                type="button"
                className="danger-btn"
                onClick={handleDelete}
                disabled={loading}
              >
                Delete Resume
              </button>
            </div>
          </div>
        ) : (
          <p className="muted">No resume uploaded yet.</p>
        )}
      </section>

      {myResume && (
        <StudentEvaluation
          resume={myResume}
          loading={loading}
          onEvaluate={handleEvaluate}
        />
      )}
    </>
  );
}

export default StudentDashboard;
