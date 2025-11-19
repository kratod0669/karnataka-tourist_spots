// backend/routes/upload.js
const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs-extra");
const log = require("../utils/logger");
const auth = require("../middlewares/auth");   // ⭐ MUST be here

const router = express.Router();

// Ensure upload folder exists
const uploadDir = path.join(__dirname, "../public/images/spots");
fs.ensureDirSync(uploadDir);

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + "_" + file.originalname.replace(/\s+/g, "_");
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Only image files allowed"));
    }
    cb(null, true);
  }
});

// ⭐ AUTH MUST COME BEFORE UPLOAD
router.post("/", auth, upload.single("photo"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded" });
  }

  const fileUrl = `${req.protocol}://${req.get("host")}/images/spots/${req.file.filename}`;

  log.action("Image uploaded");
  log.success("Saved:", req.file.filename);

  res.json({
    success: true,
    url: fileUrl,
    filename: req.file.filename
  });
});

// Multer errors
router.use((err, req, res, next) => {
  log.error("Upload error:", err.message);
  res.status(500).json({ error: err.message });
});

module.exports = router;
