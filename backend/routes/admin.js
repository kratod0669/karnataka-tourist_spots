// backend/routes/admin.js
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const router = express.Router();

// You can move these to .env later
const ADMIN_USER = "admin";
const ADMIN_PASS_HASH = bcrypt.hashSync("admin123", 10);  // change password
const JWT_SECRET = process.env.JWT_SECRET;                  // move to .env

// POST /api/admin/login
router.post("/login", async (req, res) => {
  const { username, password } = req.body;

  // Username check
  if (username !== ADMIN_USER) {
    return res.status(401).json({ error: "Invalid username" });
  }

  // Password check
  const match = await bcrypt.compare(password, ADMIN_PASS_HASH);
  if (!match) {
    return res.status(401).json({ error: "Invalid password" });
  }

  // Create JWT token
  const token = jwt.sign(
    { role: "admin" },
    JWT_SECRET,
    { expiresIn: "6h" }   // token valid for 6 hours
  );

  res.json({ token });
});

module.exports = router;
