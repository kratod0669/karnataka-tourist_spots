// backend/utils/deleteFile.js
const fs = require("fs-extra");
const path = require("path");

/**
 * Delete a file safely (does not throw an error if missing)
 * @param {*} urlOrPath  Full URL or filename
 */
async function deleteImage(urlOrPath) {
  if (!urlOrPath) return;

  const filename = path.basename(urlOrPath); // extract fileName from URL
  const fullPath = path.join(__dirname, "../public/images/spots", filename);

  try {
    await fs.remove(fullPath);
    console.log("🗑 Deleted image:", filename);
  } catch (err) {
    console.warn("⚠ Could not delete image:", filename, err.message);
  }
}

module.exports = deleteImage;
