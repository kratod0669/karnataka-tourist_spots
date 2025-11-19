// server.js
require("dotenv").config();

const path = require("path");
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");

// JWT Auth
const auth = require("./middlewares/auth");

// Routes
const adminRoutes = require("./routes/admin");
const spotsRoute = require("./routes/spots");
const eventsRoute = require("./routes/events");
const uploadRoute = require("./routes/upload");

const app = express();
const PORT = process.env.PORT || 8080;

/* ----------------------------------------------
   GLOBAL MIDDLEWARES
---------------------------------------------- */
app.use(morgan("tiny"));
app.use(express.json());

app.use(cors({
  origin: [
    "http://localhost:3000",
    "http://127.0.0.1:5500",
    "http://localhost:5500"
  ],
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

/* ----------------------------------------------
   STATIC FILES
---------------------------------------------- */
const frontendDir = path.join(__dirname, "public");
app.use(express.static(frontendDir));

// uploaded images
app.use("/images", express.static(path.join(process.cwd(), "public/images")));


/* ----------------------------------------------
   ADMIN LOGIN (NO JWT)
---------------------------------------------- */
app.use("/api/admin", adminRoutes);

/* ----------------------------------------------
   PUBLIC GET routes
---------------------------------------------- */
app.get("/api/spots", spotsRoute.publicList);
app.get("/api/spots/:id", spotsRoute.publicGet);

app.get("/api/events", eventsRoute.publicList);
app.get("/api/events/:id", eventsRoute.publicGet);

/* ----------------------------------------------
   PROTECTED CRUD routes
---------------------------------------------- */
app.post("/api/spots", auth, spotsRoute.create);
app.put("/api/spots/:id", auth, spotsRoute.update);
app.delete("/api/spots/:id", auth, spotsRoute.remove);

app.post("/api/events", auth, eventsRoute.create);
app.put("/api/events/:id", auth, eventsRoute.update);
app.delete("/api/events/:id", auth, eventsRoute.remove);

// UPLOADS
app.use("/api/upload", uploadRoute);


/* ----------------------------------------------
   FRONTEND FALLBACK
---------------------------------------------- */
// Serve spot.html explicitly
app.get("/spot.html", (req, res) => {
  res.sendFile(path.join(frontendDir, "spot.html"));
});

// Frontend fallback (index.html)
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api")) return next();
  res.sendFile(path.join(frontendDir, "index.html"));
});


/* ----------------------------------------------
   ERRORS
---------------------------------------------- */
app.use((err, req, res, next) => {
  console.error("❌ BACKEND ERROR:", err);
  res.status(err.status || 500).json({
    error: err.message || "Server Error"
  });
});

/* ----------------------------------------------
   START SERVER
---------------------------------------------- */
app.listen(PORT, () => {
  console.log(`🔥 Server running at http://localhost:${PORT}`);
});
