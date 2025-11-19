/* ============================================================
   script.js — FINAL merged & cleaned version
   Replace your existing script.js with this whole file.
   ============================================================ */

/* -------------------------
   Backend fetch helpers
   ------------------------- */
async function loadSpots() {
  try {
    const res = await fetch("/api/spots");
    if (!res.ok) throw new Error("Failed to fetch spots");
    return await res.json();
  } catch (err) {
    console.warn("loadSpots failed:", err);
    return window.__FALLBACK_SPOTS || [];
  }
}

async function loadEvents() {
  try {
    const res = await fetch("/api/events");
    if (!res.ok) throw new Error("Failed to fetch events");
    return await res.json();
  } catch (err) {
    console.warn("loadEvents failed:", err);
    return window.__FALLBACK_EVENTS || [];
  }
}

/* ============================================================
   DOM SHORTCUTS
   ============================================================ */
const galleryGrid = () => document.getElementById("galleryGrid");
const searchInput = () => document.getElementById("searchInput");
const filterTag = () => document.getElementById("filterTag");
const seeAllBtn = () => document.getElementById("seeAllBtn");
const impactSelect = () => document.getElementById("impactSelect");
const fitBtn = () => document.getElementById("fitBtn");
const locBtn = () => document.getElementById("locBtn");
const eventsListEl = () => document.getElementById("eventsList");
const langSelect = () => document.getElementById("langSelect");

/* App state */
let spots = [];
let events = [];
let showingAll = false;

/* ============================================================
   MAP INITIALIZATION (Leaflet)
   ============================================================ */
const map = L.map("map").setView([13.0, 75.0], 7);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "&copy; OpenStreetMap contributors"
}).addTo(map);

const markers = {};
const markerLayer = L.layerGroup().addTo(map);

function clearMarkers() {
  markerLayer.clearLayers();
  Object.keys(markers).forEach(k => delete markers[k]);
}

function addMarkersFor(list) {
  clearMarkers();
  list.forEach(s => {
    // defensive: ensure lat/lon exist
    if (typeof s.lat !== "number" || typeof s.lon !== "number") return;
    const m = L.marker([s.lat, s.lon]).addTo(markerLayer)
      .bindPopup(`<strong>${escapeHtml(s.title)}</strong><br>${escapeHtml(s.desc || "")}`);
    markers[s.id] = m;
    m.on("click", () => {
      const el = document.querySelector(`[data-id="${s.id}"]`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  });
}

function fitMarkers() {
  const layers = markerLayer.getLayers();
  if (!layers || layers.length === 0) return;
  const group = L.featureGroup(layers);
  map.fitBounds(group.getBounds().pad(0.2));
}

/* ============================================================
   GALLERY
   ============================================================ */
function renderGallery(list) {
  const grid = galleryGrid();
  if (!grid) return;
  grid.innerHTML = "";

  list.forEach(s => {
    const card = document.createElement("article");
    card.className = "card";
    card.dataset.id = s.id;
    card.setAttribute("role", "listitem");

    // handle missing image gracefully
    const imgSrc = s.img || "";

    card.innerHTML = `
      <img src="${escapeAttr(imgSrc)}" alt="${escapeAttr(s.title)}">
      <div class="overlay">
        <div><strong>${escapeHtml(s.title)}</strong><br><small>${escapeHtml(s.tag)}</small></div>
        <div class="badge">View</div>
      </div>
    `;

    // Click navigates to details page
    card.addEventListener("click", () => {
      // open spot details page
      window.location.href = `spot.html?id=${encodeURIComponent(s.id)}`;
    });

    grid.appendChild(card);
  });
}

/* Helper to find spot by id */
function findSpot(id) {
  return spots.find(x => x.id === id);
}

/* Focus on map marker & open popup */
function focusOnSpot(id) {
  const s = findSpot(id);
  if (!s) return;
  const m = markers[id];
  if (m) {
    map.setView([s.lat, s.lon], 12);
    m.openPopup();
  }
}

/* ============================================================
   SEARCH + FILTER
   ============================================================ */
function applyFilters() {
  const q = (searchInput()?.value || "").toLowerCase().trim();
  const tag = (filterTag()?.value || "").trim();

  const base = showingAll ? spots : spots.slice(0, 4);

  const filtered = base.filter(s => {
    const matchQ = !q || (s.title && s.title.toLowerCase().includes(q)) || (s.desc && s.desc.toLowerCase().includes(q));
    const matchTag = !tag || s.tag === tag;
    return matchQ && matchTag;
  });

  renderGallery(filtered);
  addMarkersFor(filtered);
}

/* Attach events for search & filter inputs (live) */
function wireSearchAndFilter() {
  const sIn = searchInput();
  const fTag = filterTag();
  if (sIn) sIn.addEventListener("input", applyFilters);
  if (fTag) fTag.addEventListener("change", applyFilters);
}

/* ============================================================
   SHOW ALL / SHOW LESS
   ============================================================ */
function toggleAllSpots() {
  showingAll = !showingAll;
  const btn = seeAllBtn();
  if (btn) btn.textContent = showingAll ? "Show Less" : "See All Tourist Places";
  applyFilters();
}

function wireShowAllButton() {
  const btn = seeAllBtn();
  if (!btn) return;
  btn.addEventListener("click", (ev) => {
    ev.preventDefault();
    toggleAllSpots();
  });
}

/* ============================================================
   EVENTS RENDERING
   ============================================================ */
function renderEvents() {
  const ul = eventsListEl();
  if (!ul) return;
  ul.innerHTML = "";

  const today = new Date();
  events.forEach(ev => {
    const d = new Date(ev.date);
    const daysAway = Math.ceil((d - today) / (1000 * 60 * 60 * 24));

    const li = document.createElement("li");
    li.innerHTML = `
      <div>
        <strong>${escapeHtml(ev.title)}</strong>
        <div class="small">${escapeHtml(ev.location)} • ${escapeHtml(ev.date)}</div>
      </div>
      <div class="small">
        ${daysAway <= 30 ? "<strong>Soon</strong>" : daysAway > 0 ? daysAway + " days" : "Past"}
      </div>
    `;
    ul.appendChild(li);
  });
}

/* ============================================================
   ECO IMPACT METER
   ============================================================ */
function populateImpactSelect() {
  const sel = impactSelect();
  if (!sel) return;
  sel.innerHTML = "";
  spots.forEach(s => {
    const opt = document.createElement("option");
    opt.value = s.id;
    opt.textContent = `${s.title} • ${s.tag}`;
    sel.appendChild(opt);
  });
  sel.addEventListener("change", updateImpactMeter);
}

function updateImpactMeter() {
  const sel = impactSelect();
  if (!sel) return;
  const id = sel.value || (spots[0] && spots[0].id);
  const s = findSpot(id) || {};
  const tag = s.tag || "";
  const scoreMapping = { Nature:85, Relax:75, Heritage:60, Adventure:50 };
  const score = scoreMapping[tag] || 65;
  const meter = document.getElementById("meterFill");
  if (meter) meter.style.width = score + "%";
  const text = document.getElementById("impactText");
  if (text) text.textContent = `Eco score: ${score}/100 — ${score>75 ? "Low impact (eco-friendly)" : score>50 ? "Moderate impact" : "High impact (use caution)"}`;
}

/* ============================================================
   LOCATION / FIT buttons
   ============================================================ */
function wireLocationButtons() {
  const fit = fitBtn();
  const loc = locBtn();
  if (fit) fit.addEventListener("click", (ev) => { ev.preventDefault(); fitMarkers(); });

  if (loc) loc.addEventListener("click", (ev) => {
    ev.preventDefault();
    if (!navigator.geolocation) return alert("Geolocation not supported");
    navigator.geolocation.getCurrentPosition(pos => {
      const lat = pos.coords.latitude, lon = pos.coords.longitude;
      const circle = L.circle([lat, lon], { radius: 2000, color: "#6B5B95", fillColor:"#CDA4FF", fillOpacity:0.3 }).addTo(map);
      map.setView([lat, lon], 10);
      setTimeout(() => circle.remove(), 7000);
    }, err => alert("Unable to locate: " + (err && err.message ? err.message : err)));
  });
}

/* ============================================================
   EXPLORE TOP SPOTS (button)
   ============================================================ */
function wireExploreButton() {
  const btn = document.getElementById("btn-explore") || document.getElementById("exploreBtn");
  if (!btn) return;
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    const el = document.getElementById("spots");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  });
}

/* ============================================================
   MULTILINGUAL PILL DROPDOWN + GLOBAL SELECT
   ============================================================ */
const translations = {
  en: {
    hero_title:"Discover Karnataka — Nature, Heritage & Culture",
    hero_desc:"Explore eco-trails, majestic palaces, cascading waterfalls, and ancient ruins.",
    btn_explore:"Explore Top Spots",
    btn_book:"Book a Tour",
    pill_multi:"Multilingual Support",
    pill_eco:"Eco-friendly tours",
    pill_guides:"Local Guides",
    pill_events:"Event calendar",
    spots_title:"Top Tourist Spots in Karnataka",
    map_title:"Interactive Map",
    map_tip:"Click a card to focus a spot on the map.",
    events_title:"Event Calendar",
    events_desc:"Upcoming festivals & celebrations",
    eco_title:"Eco-Impact Meter",
    eco_desc:"Shows eco-friendliness of selected spot.",
    why_title:"Why visit Karnataka?",
    why1:"Rich cultural festivals and heritage sites",
    why2:"Protected eco-trails and wildlife sanctuaries",
    why3:"Easy route planning with maps & local guides",
    next_fest_title:"Next big festival",
    next_fest_desc:"Hampi Utsav in Hampi — dates & events listed in the Events tab.",
    footer_email:"example@gmail.com", footer_number:"999999999",
    tags:{ Heritage:"Heritage", Nature:"Nature", Relax:"Relax", Adventure:"Adventure" }
  },
  kn: {
    hero_title:"ಕರ್ನಾಟಕ ಅನ್ವೇಷಿಸಿ — ಪ್ರಕೃತಿ, ಪರಂಪರೆ ಮತ್ತು ಸಂಸ್ಕೃತಿ",
    hero_desc:"ಪರಿಸರ ಮಾರ್ಗಗಳು, ಅರಮನೆಗಳು, ಜಲಪಾತಗಳು ಮತ್ತು ಐತಿಹಾಸಿಕ ಸ್ಥಳಗಳನ್ನು ಅನ್ವೇಷಿಸಿ.",
    btn_explore:"ಪ್ರಮುಖ ಸ್ಥಳಗಳು", btn_book:"ಪ್ರಯಾಣ ಬುಕ್ ಮಾಡಿ",
    pill_multi:"ಬಹುಭಾಷಾ ಬೆಂಬಲ", pill_eco:"ಪರಿಸರ ಸ್ನೇಹಿ ಪ್ರವಾಸಗಳು", pill_guides:"ಸ್ಥಳೀಯ ಮಾರ್ಗದರ್ಶಿಗಳು", pill_events:"ಕಾರ್ಯಕ್ರಮ ಕ್ಯಾಲೆಂಡರ್",
    spots_title:"ಕರ್ನಾಟಕದ ಪ್ರಮುಖ ಪ್ರವಾಸಿ ಸ್ಥಳಗಳು",
    map_title:"ಸಂವಹನ ನಕ್ಷೆ", map_tip:"ನಕ್ಷೆಯಲ್ಲಿ ಸ್ಥಳವನ್ನು ನೋಡಲು ಕಾರ್ಡ್ ಕ್ಲಿಕ್ ಮಾಡಿ.",
    events_title:"ಕಾರ್ಯಕ್ರಮ ಕ್ಯಾಲೆಂಡರ್", events_desc:"ಮುಂದಿನ ಉತ್ಸವಗಳು ಮತ್ತು ಆಚರಣೆಗಳು",
    eco_title:"ಪರಿಸರ ಪರಿಣಾಮ ಮೀಟರ್", eco_desc:"ಆಯ್ದ ಸ್ಥಳದ ಪರಿಸರ ಸ್ನೇಹಿತತ್ವವನ್ನು ತೋರಿಸುತ್ತದೆ.",
    why_title:"ಯಾಕೆ ಕರ್ನಾಟಕ?", why1:"ಸಂಸ್ಕೃತಿಯುಳ್ಳ ಹಬ್ಬಗಳು ಮತ್ತು ಪರಂಪರೆ ಸ್ಮಾರಕಗಳು", why2:"ಪರಿಸರ ಸ್ನೇಹಿ ಟ್ರೈಲ್ಸ್ ಮತ್ತು ವನ್ಯಜೀವಿ ಅಭಯಾರಣ್ಯಗಳು", why3:"ನಕ್ಷೆಗಳು ಮತ್ತು ಸ್ಥಳೀಯ ಮಾರ್ಗದರ್ಶಿಗಳೊಂದಿಗೆ ಸುಲಭ ಯೋಜನೆ",
    next_fest_title:"ಮುಂದಿನ ದೊಡ್ಡ ಉತ್ಸವ", next_fest_desc:"ಹಂಪಿ ಉತ್ಸವ — ದಿನಾಂಕಗಳು ಕಾರ್ಯಕ್ರಮ ವಿಭಾಗದಲ್ಲಿ ಲಭ್ಯ.",
    footer_email:"example@gmail.com", footer_number:"999999999",
    tags:{ Heritage:"ಪರಂಪರೆ", Nature:"ಪ್ರಕೃತಿ", Relax:"ವಿಶ್ರಾಂತಿ", Adventure:"ಸಾಹಸ" }
  },
  hi: {
    hero_title:"कर्नाटक की खोज करें — प्रकृति, विरासत और संस्कृति",
    hero_desc:"ईको-ट्रेल्स, महलों, झरनों और प्राचीन स्मारकों का अनुभव करें।",
    btn_explore:"मुख्य पर्यटन स्थल", btn_book:"टूर बुक करें",
    pill_multi:"बहुभाषी समर्थन", pill_eco:"पर्यावरण अनुकूल यात्राएँ", pill_guides:"स्थानीय गाइड", pill_events:"इवेंट कैलेंडर",
    spots_title:"कर्नाटक के शीर्ष पर्यटन स्थल",
    map_title:"इंटरएक्टिव मैप", map_tip:"स्थान देखने के लिए कार्ड पर क्लिक करें।",
    events_title:"इवेंट कैलेंडर", events_desc:"आगामी त्यौहार और आयोजन",
    eco_title:"ईको-इम्पैक्ट मीटर", eco_desc:"चयनित स्थान की पर्यावरण रेटिंग।",
    why_title:"कर्नाटक क्यों?", why1:"समृद्ध सांस्कृतिक त्योहार और विरासत स्थल", why2:"संरक्षित ईको-ट्रेल्स और वन्य अभयारण्य", why3:"मैप्स और स्थानीय गाइड्स के साथ आसान यात्रा योजना",
    next_fest_title:"अगला बड़ा त्योहार", next_fest_desc:"हम्पी उत्सव — तारीखें इवेंट टैब में उपलब्ध।",
    footer_email:"example@gmail.com", footer_number:"999999999",
    tags:{ Heritage:"विरासत", Nature:"प्रकृति", Relax:"आराम", Adventure:"साहसिक" }
  }
};

/* Map of element ID -> translation key */
const transMap = {
  "hero-title": "hero_title",
  "hero-desc": "hero_desc",
  "btn-explore": "btn_explore",
  "btn-book": "btn_book",
  "pill-multi": "pill_multi",
  "pill-eco": "pill_eco",
  "pill-guides": "pill_guides",
  "pill-events": "pill_events",
  "spots-title": "spots_title",
  "map-title": "map_title",
  "map-tip": "map_tip",
  "events-title": "events_title",
  "events-desc": "events_desc",
  "eco-title": "eco_title",
  "eco-desc": "eco_desc",
  "why-title": "why_title",
  "next-fest-title": "next_fest_title",
  "next-fest-desc": "next_fest_desc",
  "footer-email": "footer_email",
  "footer-number": "footer_number"
};

function applyLanguage(lang) {
  const t = translations[lang] || translations.en;
  // element map
  Object.keys(transMap).forEach(id => {
    const el = document.getElementById(id);
    if (el && t[transMap[id]] !== undefined) el.textContent = t[transMap[id]];
  });

  // why items
  const w1 = document.querySelector("[data-i='why1']");
  const w2 = document.querySelector("[data-i='why2']");
  const w3 = document.querySelector("[data-i='why3']");
  if (w1) w1.textContent = t.why1;
  if (w2) w2.textContent = t.why2;
  if (w3) w3.textContent = t.why3;

  // translate tags in gallery (if gallery already rendered)
  document.querySelectorAll(".card small").forEach(el => {
    const original = el.textContent.trim();
    if (t.tags && t.tags[original]) el.textContent = t.tags[original];
  });
}

/* Wire language selector on top */
function wireLanguageSelector() {
  const sel = langSelect();
  if (!sel) return;
  sel.addEventListener("change", (e) => {
    applyLanguage(e.target.value);
  });
}

/* Multilingual pill dropdown UI (the small pill under CTA) */
function wireMultilingualPill() {
  const wrapper = document.getElementById("pill-multi-wrapper");
  const pillMulti = document.getElementById("pill-multi");
  const multiMenu = document.getElementById("multi-menu");

  if (!pillMulti || !multiMenu || !wrapper) return;

  pillMulti.addEventListener("click", (ev) => {
    ev.stopPropagation();
    multiMenu.style.display = multiMenu.style.display === "block" ? "none" : "block";
  });

  multiMenu.addEventListener("click", (ev) => ev.stopPropagation());

  document.querySelectorAll(".multi-option").forEach(opt => {
    opt.addEventListener("click", () => {
      const lang = opt.dataset.lang;
      if (langSelect()) langSelect().value = lang;
      applyLanguage(lang);
      multiMenu.style.display = "none";
    });
  });

  document.addEventListener("click", (ev) => {
    if (!wrapper.contains(ev.target)) {
      multiMenu.style.display = "none";
    }
  });
}

/* ============================================================
   UTILITIES
   ============================================================ */
function escapeHtml(str = "") {
  return String(str).replace(/[&<>"']/g, function (m) {
    return ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[m];
  });
}
function escapeAttr(s = "") {
  return String(s).replace(/"/g, '&quot;');
}

/* ============================================================
   INITIALIZATION
   ============================================================ */
async function init() {
  // fetch data
  spots = await loadSpots();
  events = await loadEvents();

  // initial render
  renderGallery(spots.slice(0, 4));
  addMarkersFor(spots.slice(0, 4));
  fitMarkers();

  populateImpactSelect();
  updateImpactMeter();
  renderEvents();

  // wire controls
  wireSearchAndFilter();
  wireShowAllButton();
  wireLocationButtons();
  wireExploreButton();
  wireLanguageSelector();
  wireMultilingualPill();

  // ensure filters reflect 
  applyFilters();
}

/* when DOM is ready */
document.addEventListener("DOMContentLoaded", init);

//coming soon
function showComingSoon() {
  document.getElementById("comingSoonModal").style.display = "flex";
}

function closeComingSoon() {
  document.getElementById("comingSoonModal").style.display = "none";
}

//event calendar pill
document.addEventListener("DOMContentLoaded", () => {
  const ev = document.getElementById("pill-events-pill");
  if (ev) {
    ev.addEventListener("click", () => {
      const sec = document.getElementById("events");
      sec.scrollIntoView({ behavior: "smooth" });
    });
  }
});

