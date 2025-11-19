const fs = require("fs-extra");
const path = require("path");

async function readJson(file) {
  await fs.ensureFile(file);
  try {
    const data = await fs.readFile(file, "utf8");
    return JSON.parse(data || "[]");
  } catch (err) {
    return [];
  }
}

async function writeJson(file, data) {
  const temp = file + ".tmp";
  await fs.writeFile(temp, JSON.stringify(data, null, 2));
  await fs.move(temp, file, { overwrite: true });
}

module.exports = { readJson, writeJson };
