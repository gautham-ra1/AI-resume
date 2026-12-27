const { GoogleGenAI, Type } = require("@google/genai");

const DEFAULT_MODEL = "gemini-3.5-flash-lite";

const RATING_FIELDS = [
  "overallRating",
  "technicalSkillsRating",
  "educationRating",
  "projectsRating",
  "experienceRating",
  "presentationRating"
];

const EVALUATION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    overallRating: { type: Type.NUMBER },
    grade: { type: Type.STRING },
    technicalSkillsRating: { type: Type.NUMBER },
    educationRating: { type: Type.NUMBER },
    projectsRating: { type: Type.NUMBER },
    experienceRating: { type: Type.NUMBER },
    presentationRating: { type: Type.NUMBER },
    candidateOverview: { type: Type.STRING },
    technicalSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
    strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
    weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
    missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
    improvementSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
    detailedExplanation: { type: Type.STRING }
  },
  required: [
    ...RATING_FIELDS,
    "grade",
    "candidateOverview",
    "technicalSkills",
    "strengths",
    "weaknesses",
    "missingSkills",
    "improvementSuggestions",
    "detailedExplanation"
  ]
};

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error("GEMINI_API_KEY is not configured on the server.");
    err.statusCode = 500;
    throw err;
  }
  return new GoogleGenAI({ apiKey });
}

function getModel() {
  return (process.env.GEMINI_MODEL || DEFAULT_MODEL).trim();
}

function sanitizeJsonResponse(rawText) {
  const trimmed = (rawText || "").trim();
  const stripped = trimmed
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const firstBrace = stripped.indexOf("{");
  const lastBrace = stripped.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return stripped.slice(firstBrace, lastBrace + 1);
  }
  return stripped;
}

function validateEvaluation(evaluation) {
  if (!evaluation || typeof evaluation !== "object") {
    const err = new Error("AI returned an invalid evaluation payload.");
    err.statusCode = 502;
    throw err;
  }

  for (const field of RATING_FIELDS) {
    const value = Number(evaluation[field]);
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      const err = new Error(`Invalid AI evaluation score for ${field}.`);
      err.statusCode = 502;
      throw err;
    }
    evaluation[field] = Math.round(value);
  }

  const stringFields = ["grade", "candidateOverview", "detailedExplanation"];
  for (const field of stringFields) {
    evaluation[field] = typeof evaluation[field] === "string" ? evaluation[field].trim() : "";
  }

  const arrayFields = [
    "technicalSkills",
    "strengths",
    "weaknesses",
    "missingSkills",
    "improvementSuggestions"
  ];
  for (const field of arrayFields) {
    evaluation[field] = Array.isArray(evaluation[field])
      ? evaluation[field].map((item) => String(item).trim()).filter(Boolean)
      : [];
  }

  return evaluation;
}

async function evaluateResume(resumeText) {
  const ai = getClient();

  const prompt = `You are a professional technical recruiter and resume evaluator.

Analyze the following student resume carefully and give realistic, fair ratings out of 100.

Evaluate:
1. Technical Skills
2. Education
3. Projects
4. Work Experience
5. Resume Presentation

Rules:
- Give realistic marks between 0 and 100.
- Assign a clear letter grade (e.g., A+, A, B+, B, C+, C, D).
- Do not invent candidate information.
- Do not penalize freshers for having limited or no formal work experience.
- Explain every important weakness clearly.
- Give practical, actionable improvement suggestions.
- Treat missing information as unknown, not as proof of lack of ability.

RESUME:
${resumeText}`;

  const result = await ai.models.generateContent({
    model: getModel(),
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: EVALUATION_SCHEMA
    }
  });

  const cleaned = sanitizeJsonResponse(result.text);

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    const err = new Error("Failed to parse structured JSON response from Gemini AI.");
    err.statusCode = 502;
    throw err;
  }

  return validateEvaluation(parsed);
}

async function generateResumeSummary(resumeText) {
  const ai = getClient();

  const prompt = `Prepare a concise, well-structured professional resume summary for an academic placement admin.
Include:
- Candidate Overview
- Key Technical Skills
- Education
- Projects & Experience
- Top Strengths
- Recommended Improvements

Use ONLY the provided resume text. Do not invent facts.

RESUME:
${resumeText}`;

  const result = await ai.models.generateContent({
    model: getModel(),
    contents: prompt
  });

  const summary = (result.text || "").trim();
  if (!summary) {
    const err = new Error("Gemini AI returned an empty summary.");
    err.statusCode = 502;
    throw err;
  }

  return summary;
}

module.exports = {
  evaluateResume,
  generateResumeSummary,
  validateEvaluation,
  sanitizeJsonResponse,
  RATING_FIELDS
};
