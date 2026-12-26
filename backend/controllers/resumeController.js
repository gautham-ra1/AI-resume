const mongoose = require("mongoose");
const pdf = require("pdf-parse");
const Resume = require("../models/Resume");
const { evaluateResume, generateResumeSummary } = require("../services/geminiService");

const MAX_RESUME_TEXT_LENGTH = 18000;

function isPdfBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
}

function sanitizeDownloadFilename(name) {
  return String(name || "Resume.pdf").replace(/["\r\n\\]/g, "_");
}

async function extractResumeTextFromBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    const err = new Error("Resume PDF data is missing.");
    err.statusCode = 404;
    throw err;
  }

  const parsed = await pdf(buffer);
  const text = (parsed.text || "").slice(0, MAX_RESUME_TEXT_LENGTH).trim();

  if (!text) {
    const err = new Error(
      "Could not extract readable text from this PDF. Ensure it is not a scanned image."
    );
    err.statusCode = 400;
    throw err;
  }

  return text;
}

function assertValidObjectId(id) {
  if (!mongoose.isValidObjectId(id)) {
    const err = new Error("Invalid resume ID.");
    err.statusCode = 400;
    throw err;
  }
}

function stripFileData(resumeDoc) {
  const obj = resumeDoc.toObject ? resumeDoc.toObject() : { ...resumeDoc };
  delete obj.fileData;
  return obj;
}

// STUDENT: Upload or Replace Resume (stored in MongoDB, no local disk required)
exports.uploadResume = async (req, res, next) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ message: "Please select a PDF resume." });
    }

    if (!isPdfBuffer(req.file.buffer)) {
      return res.status(400).json({ message: "Uploaded file is not a valid PDF document." });
    }

    const existingResumes = await Resume.find({ user: req.user.id }).select("_id");

    const resume = await Resume.create({
      user: req.user.id,
      originalName: req.file.originalname,
      contentType: req.file.mimetype || "application/pdf",
      fileSize: req.file.size,
      fileData: req.file.buffer
    });

    if (existingResumes.length > 0) {
      const oldIds = existingResumes.map((r) => r._id);
      await Resume.deleteMany({ _id: { $in: oldIds } });
    }

    return res.status(201).json({
      message: "Resume uploaded successfully.",
      resume: stripFileData(resume)
    });
  } catch (error) {
    return next(error);
  }
};

// STUDENT: Get Only Own Resume
exports.getMyResume = async (req, res, next) => {
  try {
    const resume = await Resume.findOne({ user: req.user.id }).sort({ uploadedAt: -1 });
    return res.json({ resume });
  } catch (error) {
    return next(error);
  }
};

// ADMIN: Get All Resumes
exports.getAllResumes = async (req, res, next) => {
  try {
    const resumes = await Resume.find()
      .populate("user", "name email usn")
      .sort({ uploadedAt: -1 });

    return res.json({ resumes });
  } catch (error) {
    return next(error);
  }
};

// DOWNLOAD RESUME (Owner or Admin)
exports.downloadResume = async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id);

    const resume = await Resume.findById(req.params.id).select("+fileData");
    if (!resume) {
      return res.status(404).json({ message: "Resume not found." });
    }

    if (req.user.role !== "admin" && String(resume.user) !== req.user.id) {
      return res.status(403).json({ message: "Access denied." });
    }

    if (!resume.fileData || resume.fileData.length === 0) {
      return res.status(404).json({ message: "Resume file data not found." });
    }

    const safeName = sanitizeDownloadFilename(resume.originalName);
    res.setHeader("Content-Type", resume.contentType || "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${safeName}"`);
    return res.send(resume.fileData);
  } catch (error) {
    return next(error);
  }
};

// DELETE RESUME (Owner or Admin)
exports.deleteResume = async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id);

    const resume = await Resume.findById(req.params.id);
    if (!resume) {
      return res.status(404).json({ message: "Resume not found." });
    }

    if (req.user.role !== "admin" && String(resume.user) !== req.user.id) {
      return res.status(403).json({ message: "Access denied." });
    }

    await Resume.deleteOne({ _id: resume._id });
    return res.json({ message: "Resume deleted successfully." });
  } catch (error) {
    return next(error);
  }
};

// ADMIN: Generate Gemini Summary
exports.generateSummary = async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id);

    const resume = await Resume.findById(req.params.id).select("+fileData");
    if (!resume) {
      return res.status(404).json({ message: "Resume not found." });
    }

    const resumeText = await extractResumeTextFromBuffer(resume.fileData);
    const summary = await generateResumeSummary(resumeText);

    resume.summary = summary;
    await resume.save();

    return res.json({
      message: "AI summary generated successfully.",
      summary: resume.summary
    });
  } catch (error) {
    return next(error);
  }
};

// STUDENT: Gemini AI Resume Evaluation
exports.evaluateMyResume = async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id);

    const resume = await Resume.findOne({
      _id: req.params.id,
      user: req.user.id
    }).select("+fileData");

    if (!resume) {
      return res.status(404).json({ message: "Your resume was not found." });
    }

    const resumeText = await extractResumeTextFromBuffer(resume.fileData);
    const evaluation = await evaluateResume(resumeText);

    resume.overallRating = evaluation.overallRating;
    resume.grade = evaluation.grade;
    resume.technicalSkillsRating = evaluation.technicalSkillsRating;
    resume.educationRating = evaluation.educationRating;
    resume.projectsRating = evaluation.projectsRating;
    resume.experienceRating = evaluation.experienceRating;
    resume.presentationRating = evaluation.presentationRating;
    resume.candidateOverview = evaluation.candidateOverview;
    resume.technicalSkills = evaluation.technicalSkills;
    resume.strengths = evaluation.strengths;
    resume.weaknesses = evaluation.weaknesses;
    resume.missingSkills = evaluation.missingSkills;
    resume.improvementSuggestions = evaluation.improvementSuggestions;
    resume.detailedExplanation = evaluation.detailedExplanation;
    resume.evaluatedAt = new Date();

    await resume.save();

    return res.json({
      message: "Gemini AI Resume Evaluation completed!",
      evaluation,
      resume: stripFileData(resume)
    });
  } catch (error) {
    return next(error);
  }
};
