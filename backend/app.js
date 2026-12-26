const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const resumeRoutes = require("./routes/resumeRoutes");
const { notFoundHandler, errorHandler } = require("./middleware/errorMiddleware");

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", 1);

// Basic security headers
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});

function normalizeOrigin(url) {
  return String(url || "").trim().replace(/\/+$/, "");
}

function getAllowedOrigins() {
  const configured = process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(",")
    : ["http://localhost:5173", "http://127.0.0.1:5173"];

  return configured.map(normalizeOrigin).filter(Boolean);
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const allowedOrigins = getAllowedOrigins();
      const normalized = normalizeOrigin(origin);

      if (allowedOrigins.includes("*") || allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }

      const err = new Error("CORS policy: Origin not allowed.");
      err.statusCode = 403;
      return callback(err);
    },
    credentials: true
  })
);

app.use(express.json({ limit: "1mb" }));

// Health check endpoints
app.get("/", (req, res) => {
  res.json({ status: "ok", message: "AI Resume Builder Backend is running." });
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/resume", resumeRoutes);

// 404 & centralized error handlers
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
