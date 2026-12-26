const express = require("express");
const multer = require("multer");
const path = require("path");

const { protect, adminOnly, studentOnly } = require("../middleware/authMiddleware");
const {
  uploadResume,
  getMyResume,
  getAllResumes,
  downloadResume,
  deleteResume,
  generateSummary,
  evaluateMyResume
} = require("../controllers/resumeController");

const router = express.Router();

// Use memoryStorage so uploads work reliably on stateless/ephemeral hosts (Render, Railway)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (file.mimetype === "application/pdf" && ext === ".pdf") {
      cb(null, true);
    } else {
      const err = new Error("Only PDF files are allowed.");
      err.statusCode = 400;
      cb(err);
    }
  }
});

// Student routes
router.post("/upload", protect, studentOnly, upload.single("resume"), uploadResume);
router.get("/my", protect, studentOnly, getMyResume);
router.post("/evaluate/:id", protect, studentOnly, evaluateMyResume);

// Shared authenticated routes (owner or admin enforced in controller)
router.get("/download/:id", protect, downloadResume);
router.delete("/:id", protect, deleteResume);

// Admin routes
router.get("/all", protect, adminOnly, getAllResumes);
router.post("/summary/:id", protect, adminOnly, generateSummary);

module.exports = router;
