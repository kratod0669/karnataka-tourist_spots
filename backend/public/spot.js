async function loadSpots() {
  const res = await fetch("/api/spots");
  return res.json();
}

function getID() {
  return new URLSearchParams(window.location.search).get("id");
}

async function initSpot() {
  const spots = await loadSpots();
  const id = getID();

  const spot = spots.find(s => s.id === id);

  if (!spot) {
    document.getElementById("spot-container").innerHTML = "<p>Spot not found.</p>";
    return;
  }

  // Render spot details
  document.getElementById("spot-container").innerHTML = `
    <div class="panel">
      <img src="${spot.img}" 
           style="width:100%; border-radius:12px; max-height:320px; object-fit:cover; margin-bottom:12px;">
      <h2 style="color:var(--accent);">${spot.title}</h2>
      <p class="small">${spot.tag}</p>
      <p style="line-height:1.6; margin-top:14px;">${spot.history}</p>
    </div>
  `;

  // Gallery
  const gallery = document.getElementById("gallery");
  gallery.innerHTML = "";
  (spot.images || []).forEach(url => {
    const img = document.createElement("img");
    img.src = url;
    img.className = "gallery-img";
    gallery.appendChild(img);
  });

  // Map
  const map = L.map("detailMap").setView([spot.lat, spot.lon], 12);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap"
  }).addTo(map);

  L.marker([spot.lat, spot.lon]).addTo(map).bindPopup(spot.title).openPopup();
}

initSpot();
