const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = "test-jwt-secret-key";

const { protect, adminOnly, studentOnly } = require("../middleware/authMiddleware");
const { errorHandler, notFoundHandler } = require("../middleware/errorMiddleware");
const {
  validateEvaluation,
  sanitizeJsonResponse
} = require("../services/geminiService");
const app = require("../app");

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    }
  };
}

test("protect rejects missing Authorization header", () => {
  const req = { headers: {} };
  const res = createMockRes();
  let calledNext = false;

  protect(req, res, () => {
    calledNext = true;
  });

  assert.equal(calledNext, false);
  assert.equal(res.statusCode, 401);
  assert.match(res.body.message, /Authentication required/i);
});

test("protect accepts valid Bearer token and populates req.user", () => {
  const token = jwt.sign({ id: "507f1f77bcf86cd799439011", role: "user" }, process.env.JWT_SECRET);
  const req = { headers: { authorization: `Bearer ${token}` } };
  const res = createMockRes();
  let calledNext = false;

  protect(req, res, () => {
    calledNext = true;
  });

  assert.equal(calledNext, true);
  assert.equal(req.user.id, "507f1f77bcf86cd799439011");
  assert.equal(req.user.role, "user");
});

test("adminOnly and studentOnly enforce role boundaries", () => {
  const res1 = createMockRes();
  adminOnly({ user: { role: "user" } }, res1, () => assert.fail("should not allow user"));
  assert.equal(res1.statusCode, 403);

  const res2 = createMockRes();
  studentOnly({ user: { role: "admin" } }, res2, () => assert.fail("should not allow admin"));
  assert.equal(res2.statusCode, 403);
});

test("sanitizeJsonResponse strips markdown fences and surrounding prose", () => {
  const raw = 'Here is the result:\n```json\n{"overallRating": 84}\n```\nHope this helps!';
  assert.equal(sanitizeJsonResponse(raw), '{"overallRating": 84}');
});

test("validateEvaluation validates and normalizes valid AI payload", () => {
  const result = validateEvaluation({
    overallRating: 82.4,
    grade: " A ",
    technicalSkillsRating: 85,
    educationRating: 80,
    projectsRating: 88,
    experienceRating: 70,
    presentationRating: 84,
    candidateOverview: " Solid fresher ",
    technicalSkills: [" React ", "", "Node.js"],
    strengths: ["Good projects"],
    weaknesses: ["Needs metrics"],
    missingSkills: ["Docker"],
    improvementSuggestions: ["Quantify impact"],
    detailedExplanation: "Detailed feedback."
  });

  assert.equal(result.overallRating, 82);
  assert.equal(result.grade, "A");
  assert.deepEqual(result.technicalSkills, ["React", "Node.js"]);
});

test("validateEvaluation throws 502 for out-of-range scores", () => {
  assert.throws(
    () =>
      validateEvaluation({
        overallRating: 150,
        technicalSkillsRating: 80,
        educationRating: 80,
        projectsRating: 80,
        experienceRating: 80,
        presentationRating: 80
      }),
    (err) => err.statusCode === 502
  );
});

test("errorHandler returns JSON 400 for Mongoose CastError", () => {
  const res = createMockRes();
  errorHandler({ name: "CastError", message: "bad id" }, { method: "GET", originalUrl: "/x" }, res, () => {});
  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /Invalid resource ID/i);
});

test("notFoundHandler returns JSON 404", () => {
  const res = createMockRes();
  notFoundHandler({ method: "GET", originalUrl: "/uploads/secret.pdf" }, res);
  assert.equal(res.statusCode, 404);
});

test("HTTP server handles trailing-slash FRONTEND_URL CORS, blocks /uploads, and serves /api/health", async () => {
  const prevFrontendUrl = process.env.FRONTEND_URL;
  process.env.FRONTEND_URL = "https://resume-app.vercel.app/";

  const server = app.listen(0);
  const { port } = server.address();

  try {
    const healthRes = await fetch(`http://127.0.0.1:${port}/api/health`, {
      headers: { Origin: "https://resume-app.vercel.app" }
    });
    assert.equal(healthRes.status, 200);
    assert.equal(
      healthRes.headers.get("access-control-allow-origin"),
      "https://resume-app.vercel.app"
    );
    const healthBody = await healthRes.json();
    assert.equal(healthBody.status, "ok");

    const uploadsRes = await fetch(`http://127.0.0.1:${port}/uploads/test.pdf`);
    assert.equal(uploadsRes.status, 404);

    const protectedRes = await fetch(`http://127.0.0.1:${port}/api/resume/all`);
    assert.equal(protectedRes.status, 401);
  } finally {
    process.env.FRONTEND_URL = prevFrontendUrl || "";
    await new Promise((resolve) => server.close(resolve));
  }
});
