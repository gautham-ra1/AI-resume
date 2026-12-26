const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

const createToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: "7d"
  });

const serializeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  usn: user.usn,
  role: user.role
});

exports.register = async (req, res, next) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const usn = String(req.body.usn || "").trim().toUpperCase();
    const password = String(req.body.password || "");

    if (!name || !email || !usn || !password) {
      return res.status(400).json({ message: "All fields (name, email, USN, password) are required." });
    }

    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: "Please provide a valid email address." });
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      return res
        .status(400)
        .json({ message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.` });
    }

    const existing = await User.findOne({ $or: [{ email }, { usn }] });
    if (existing) {
      return res.status(409).json({ message: "Email or USN is already registered." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      usn,
      password: hashedPassword,
      role: "user"
    });

    return res.status(201).json({
      message: "Registration successful",
      token: createToken(user),
      user: serializeUser(user)
    });
  } catch (error) {
    return next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const role = req.body.role ? String(req.body.role).trim() : "";

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const user = await User.findOne({ email });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    if (role && user.role !== role) {
      return res.status(403).json({ message: "Incorrect login role for this account." });
    }

    return res.json({
      message: "Login successful",
      token: createToken(user),
      user: serializeUser(user)
    });
  } catch (error) {
    return next(error);
  }
};
