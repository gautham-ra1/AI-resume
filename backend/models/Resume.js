const mongoose = require("mongoose");

const resumeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    originalName: {
      type: String,
      required: true
    },

    contentType: {
      type: String,
      default: "application/pdf"
    },

    fileSize: {
      type: Number,
      default: 0
    },

    // Stored in MongoDB so uploads persist on ephemeral cloud hosts (Render/Railway).
    // select: false keeps list queries (GET /api/resume/all) fast and lightweight.
    fileData: {
      type: Buffer,
      required: true,
      select: false
    },

    summary: {
      type: String,
      default: ""
    },

    // Gemini AI Evaluation
    overallRating: {
      type: Number,
      default: null
    },

    grade: {
      type: String,
      default: ""
    },

    technicalSkillsRating: {
      type: Number,
      default: null
    },

    educationRating: {
      type: Number,
      default: null
    },

    projectsRating: {
      type: Number,
      default: null
    },

    experienceRating: {
      type: Number,
      default: null
    },

    presentationRating: {
      type: Number,
      default: null
    },

    candidateOverview: {
      type: String,
      default: ""
    },

    technicalSkills: {
      type: [String],
      default: []
    },

    strengths: {
      type: [String],
      default: []
    },

    weaknesses: {
      type: [String],
      default: []
    },

    missingSkills: {
      type: [String],
      default: []
    },

    improvementSuggestions: {
      type: [String],
      default: []
    },

    detailedExplanation: {
      type: String,
      default: ""
    },

    evaluatedAt: {
      type: Date,
      default: null
    },

    uploadedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Resume", resumeSchema);
