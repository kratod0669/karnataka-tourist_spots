// routes/events.js
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const { readJson, writeJson } = require("../utils/fileDb");
const log = require("../utils/logger");

const DATA_PATH = path.join(__dirname, "../data/events.json");

/* ----------------------------------------------
   HELPERS
---------------------------------------------- */
async function readAllEvents() {
  const list = await readJson(DATA_PATH);
  return list.sort((a, b) => new Date(a.date) - new Date(b.date));
}
async function readEventById(id) {
  const list = await readJson(DATA_PATH);
  return list.find(ev => String(ev.id) === String(id));
}

/* ----------------------------------------------
   PUBLIC ROUTES
---------------------------------------------- */
exports.publicList = async (req, res) => {
  try {
    res.json(await readAllEvents());
  } catch (err) {
    log.error("GET events failed", err);
    res.status(500).json({ error: "Server error" });
  }
};

exports.publicUpcoming = async (req, res) => {
  try {
    const all = await readAllEvents();
    const today = new Date();
    res.json(all.filter(ev => new Date(ev.date) >= today));
  } catch (err) {
    log.error("Upcoming failed", err);
    res.status(500).json({ error: "Server error" });
  }
};

exports.publicGet = async (req, res) => {
  try {
    const event = await readEventById(req.params.id);
    if (!event) return res.status(404).json({ error: "Not found" });
    res.json(event);
  } catch (err) {
    log.error("GET event failed", err);
    res.status(500).json({ error: "Server error" });
  }
};

/* ----------------------------------------------
   PROTECTED ROUTES (JWT REQUIRED)
---------------------------------------------- */
exports.create = async (req, res) => {
  try {
    const list = await readAllEvents();
    const p = req.body;

    const ev = {
      id: uuidv4(),
      title: p.title || "",
      location: p.location || "",
      date: p.date || "",
      desc: p.desc || "",
      img: p.img || null
    };

    list.push(ev);
    await writeJson(DATA_PATH, list);

    log.action("Event created:", ev.title);
    res.status(201).json(ev);
  } catch (err) {
    log.error("Create event fail:", err);
    res.status(500).json({ error: "Server error" });
  }
};

exports.update = async (req, res) => {
  try {
    const list = await readAllEvents();
    const idx = list.findIndex(ev => String(ev.id) === String(req.params.id));
    if (idx === -1) return res.status(404).json({ error: "Not found" });

    const p = req.body;
    const existing = list[idx];

    const updated = {
      ...existing,
      title: p.title ?? existing.title,
      location: p.location ?? existing.location,
      date: p.date ?? existing.date,
      desc: p.desc ?? existing.desc,
      img: p.img ?? existing.img
    };

    list[idx] = updated;
    await writeJson(DATA_PATH, list);

    log.action("Event updated:", updated.title);
    res.json(updated);
  } catch (err) {
    log.error("Update event error:", err);
    res.status(500).json({ error: "Server error" });
  }
};

exports.remove = async (req, res) => {
  try {
    let list = await readAllEvents();
    const event = list.find(ev => String(ev.id) === String(req.params.id));
    if (!event) return res.status(404).json({ error: "Not found" });

    list = list.filter(ev => String(ev.id) !== String(req.params.id));
    await writeJson(DATA_PATH, list);

    log.action("Event deleted:", event.title);
    res.json({ success: true });
  } catch (err) {
    log.error("Delete event error:", err);
    res.status(500).json({ error: "Server error" });
  }
};
