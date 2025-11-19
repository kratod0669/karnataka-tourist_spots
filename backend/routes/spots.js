// routes/spots.js
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const { readJson, writeJson } = require("../utils/fileDb");
const deleteImage = require("../utils/deleteFile");
const log = require("../utils/logger");

const DATA_PATH = path.join(__dirname, "../data/spots.json");

/* ----------------------------------------------
   HELPERS
---------------------------------------------- */
async function readAllSpots() {
  return await readJson(DATA_PATH);
}
async function readSpotById(id) {
  const list = await readJson(DATA_PATH);
  return list.find(s => s.id === id);
}

/* ----------------------------------------------
   PUBLIC (NO AUTH REQUIRED)
---------------------------------------------- */
exports.publicList = async (req, res) => {
  try {
    res.json(await readAllSpots());
  } catch (err) {
    log.error("Failed GET spots", err);
    res.status(500).json({ error: "Server error" });
  }
};

exports.publicGet = async (req, res) => {
  try {
    const spot = await readSpotById(req.params.id);
    if (!spot) return res.status(404).json({ error: "Spot not found" });
    res.json(spot);
  } catch (err) {
    log.error("Failed GET spot by id", err);
    res.status(500).json({ error: "Server error" });
  }
};

/* ----------------------------------------------
   PROTECTED ROUTES (JWT REQUIRED)
---------------------------------------------- */
exports.create = async (req, res) => {
  try {
    const list = await readAllSpots();
    const p = req.body;

    const spot = {
      id: uuidv4(),
      title: p.title || "",
      tag: p.tag || "",
      history: p.history || "",
      lat: p.lat || null,
      lon: p.lon || null,
      img: p.img || null,
      images: Array.isArray(p.images) ? p.images.filter(Boolean) : []
    };

    list.push(spot);
    await writeJson(DATA_PATH, list);

    log.action("Spot created:", spot.title);
    res.status(201).json(spot);
  } catch (err) {
    log.error("Create spot fail:", err);
    res.status(500).json({ error: "Server error" });
  }
};

exports.update = async (req, res) => {
  try {
    const list = await readAllSpots();
    const idx = list.findIndex(s => s.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: "Not found" });

    const p = req.body;
    const existing = list[idx];

    const updated = {
      ...existing,
      title: p.title ?? existing.title,
      tag: p.tag ?? existing.tag,
      history: p.history ?? existing.history,
      lat: p.lat ?? existing.lat,
      lon: p.lon ?? existing.lon,
      img: p.img ?? existing.img,
      images: Array.isArray(p.images) ? p.images.filter(Boolean) : existing.images
    };

    list[idx] = updated;
    await writeJson(DATA_PATH, list);

    log.action("Spot updated:", updated.title);
    res.json(updated);
  } catch (err) {
    log.error("Update error:", err);
    res.status(500).json({ error: "Server error" });
  }
};

exports.remove = async (req, res) => {
  try {
    let list = await readAllSpots();
    const spot = list.find(s => s.id === req.params.id);
    if (!spot) return res.status(404).json({ error: "Not found" });

    if (spot.img) await deleteImage(spot.img);
    if (Array.isArray(spot.images))
      for (const img of spot.images) await deleteImage(img);

    list = list.filter(s => s.id !== req.params.id);
    await writeJson(DATA_PATH, list);

    log.action("Spot deleted:", spot.title);
    res.json({ success: true });
  } catch (err) {
    log.error("Delete error:", err);
    res.status(500).json({ error: "Server error" });
  }
};
