// Copyright 2026 Open Virtual Fence contributors
// SPDX-License-Identifier: LicenseRef-MITNC-1.0

import {
  KIND,
  TRACK_KIND,
  acceptNextVersion,
  createBoundary,
  isMovingInward,
  positionRecord,
  sampleWalk,
  welfareDecision,
  withHash,
  zoneAt,
} from "../src/boundary.mjs";

const STORAGE_KEY = "olf-boundary-v1";
const state = {
  corners: [],
  closed: false,
  collar: null,
  previousCollar: null,
  track: [],
  loadedVersion: 0,
  walkTimer: null,
};

const els = {
  id: document.querySelector("#boundary-id"),
  version: document.querySelector("#version"),
  margin: document.querySelector("#margin"),
  zone: document.querySelector("#zone-line"),
  decision: document.querySelector("#decision-line"),
  hash: document.querySelector("#hash-line"),
  errors: document.querySelector("#errors"),
  audioDone: document.querySelector("#audio-done"),
  pulseEnabled: document.querySelector("#pulse-enabled"),
  pulseCount: document.querySelector("#pulse-count"),
};

if (!window.L) {
  els.zone.textContent = "The map library did not load. Connect to the network and reload, or run the node tests for the boundary checks.";
  throw new Error("Leaflet did not load");
}

const map = window.L.map("map", { worldCopyJump: true }).setView([0, 0], 2);
window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: "&copy; OpenStreetMap",
}).addTo(map);

const drawn = window.L.layerGroup().addTo(map);
const collarLayer = window.L.layerGroup().addTo(map);
let collarMarker = null;
let statusToken = 0;

function collarIcon(color) {
  return window.L.divIcon({
    className: "collar-icon",
    html: `<span style="background:${color}"></span>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

function readMeta() {
  return {
    boundaryId: els.id.value.trim(),
    version: Number(els.version.value),
    warningMarginM: Number(els.margin.value),
    ring: state.corners.map((corner) => ({ lon: corner.lng, lat: corner.lat })),
  };
}

function currentBoundary() {
  if (!state.closed) return { ok: false, errors: ["Close the ring before exporting."], boundary: null };
  return createBoundary(readMeta());
}

function showErrors(errors) {
  els.errors.replaceChildren();
  for (const error of errors) {
    const item = document.createElement("li");
    item.textContent = error;
    els.errors.append(item);
  }
}

function redraw() {
  drawn.clearLayers();
  const latlngs = state.corners.map((corner) => [corner.lat, corner.lng]);
  if (latlngs.length >= 2) {
    const shape = state.closed ? window.L.polygon(latlngs) : window.L.polyline(latlngs);
    shape.setStyle({ color: "#243628", weight: 3, fillOpacity: 0.12 });
    shape.addTo(drawn);
  }
  state.corners.forEach((corner, index) => {
    const marker = window.L.circleMarker(corner, {
      radius: 6,
      color: "#243628",
      fillColor: "#f4f1e8",
      fillOpacity: 1,
      weight: 2,
    });
    marker.addTo(drawn);
    if (!state.closed) {
      marker.on("click", (event) => {
        window.L.DomEvent.stopPropagation(event);
        if (index === 0 && state.corners.length >= 3) closeRing();
      });
    }
  });
  refreshStatus();
}

function placeCollar(latlng, { record = true } = {}) {
  state.previousCollar = state.collar;
  state.collar = { lon: latlng.lng, lat: latlng.lat };
  if (!collarMarker) {
    collarMarker = window.L.marker(latlng, {
      draggable: true,
      title: "Collar marker",
      icon: collarIcon("#1c2416"),
    });
    collarMarker.addTo(collarLayer);
    collarMarker.on("dragend", () => {
      placeCollar(collarMarker.getLatLng());
    });
  }
  collarMarker.setLatLng(latlng);
  if (record && state.closed) state.track.push({ lon: latlng.lng, lat: latlng.lat });
  refreshStatus();
}

function refreshStatus() {
  const token = ++statusToken;
  const created = state.closed ? createBoundary(readMeta()) : { ok: false, errors: [], boundary: null };
  showErrors(created.errors);
  if (!state.collar) {
    els.zone.textContent = state.closed
      ? "Ring closed. Click the map to drop the collar marker."
      : "Click the map to add corners. Click the first corner, or Close ring, when you are done.";
    els.zone.className = "zone-invalid";
    els.decision.textContent = "";
    els.hash.textContent = "";
    return;
  }
  if (!created.ok) {
    els.zone.textContent = "The ring is not a valid boundary yet.";
    els.zone.className = "zone-invalid";
    els.decision.textContent = "";
    return;
  }
  const zone = zoneAt(state.collar, created.boundary);
  const movingInward = isMovingInward(state.previousCollar, state.collar, created.boundary);
  const decision = welfareDecision({
    zone,
    gpsValid: true,
    boundaryValid: true,
    movingInward,
    audioCompleted: els.audioDone.checked,
    pulseEnabled: els.pulseEnabled.checked,
    pulsesSinceReturn: Number(els.pulseCount.value),
  });
  const labels = { inside: "Inside", warning: "Warning margin", outside: "Outside", invalid: "Invalid" };
  els.zone.textContent = `${labels[zone] ?? zone}. ${movingInward ? "Heading back in." : "Not a return step."}`;
  els.zone.className = `zone-${zone}`;
  const audio = decision.audio ? "Audio would play." : "Audio stays quiet.";
  const pulse = decision.pulse
    ? "Rules would allow a pulse. This page has no pulse output."
    : "Pulse stays off.";
  els.decision.textContent = `${audio} ${pulse}`;
  if (collarMarker) {
    const fill = { inside: "#1f6b3a", warning: "#8a4b12", outside: "#8d2d2d", invalid: "#5c6454" }[zone];
    collarMarker.setIcon(collarIcon(fill));
  }
  withHash(created.boundary).then((hashed) => {
    if (token !== statusToken) return;
    els.hash.textContent = `Version ${hashed.version}, hash ${hashed.content_hash.slice(0, 12)}.`;
  }).catch(() => {
    if (token === statusToken) els.hash.textContent = "";
  });
}

function closeRing() {
  const created = createBoundary(readMeta());
  if (!created.ok) {
    showErrors(created.errors.length ? created.errors : ["Add at least three corners."]);
    return;
  }
  const versionCheck = acceptNextVersion(state.loadedVersion, Number(els.version.value));
  if (state.loadedVersion && !versionCheck.ok && Number(els.version.value) !== state.loadedVersion) {
    showErrors(versionCheck.errors);
    return;
  }
  state.closed = true;
  redraw();
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(created.boundary));
}

function download(filename, value) {
  const blob = new Blob([`${JSON.stringify(value, null, 2)}\n`], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

map.on("click", (event) => {
  if (state.closed) {
    placeCollar(event.latlng);
    return;
  }
  state.corners.push(event.latlng);
  redraw();
});

document.querySelector("#close-ring").addEventListener("click", closeRing);
document.querySelector("#reopen-ring").addEventListener("click", () => {
  state.closed = false;
  redraw();
});
document.querySelector("#undo").addEventListener("click", () => {
  if (state.closed) return;
  state.corners.pop();
  redraw();
});
document.querySelector("#clear").addEventListener("click", () => {
  stopWalk();
  state.corners = [];
  state.closed = false;
  state.collar = null;
  state.previousCollar = null;
  state.track = [];
  state.loadedVersion = 0;
  collarLayer.clearLayers();
  collarMarker = null;
  redraw();
});

document.querySelector("#export").addEventListener("click", async () => {
  const created = currentBoundary();
  if (!created.ok) {
    showErrors(created.errors);
    return;
  }
  const versionCheck = acceptNextVersion(state.loadedVersion, created.boundary.version);
  if (state.loadedVersion && created.boundary.version !== state.loadedVersion && !versionCheck.ok) {
    showErrors(versionCheck.errors);
    return;
  }
  const hashed = await withHash(created.boundary);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(hashed));
  download("boundary.json", hashed);
});

document.querySelector("#import").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  const text = await file.text();
  loadDocument(JSON.parse(text));
  event.target.value = "";
});

document.querySelector("#example").addEventListener("click", async () => {
  const response = await fetch(new URL("../examples/boundary.example.json", import.meta.url));
  loadDocument(await response.json());
});

async function loadDocument(doc) {
  if (doc.kind !== KIND) {
    showErrors(["That file is not a boundary export."]);
    return;
  }
  const created = createBoundary({
    boundaryId: doc.boundary_id,
    version: doc.version,
    warningMarginM: doc.warning_margin_m,
    ring: doc.ring,
  });
  if (!created.ok) {
    showErrors(created.errors);
    return;
  }
  if (doc.content_hash) {
    const hashed = await withHash(created.boundary);
    if (hashed.content_hash !== doc.content_hash) {
      showErrors(["The file hash does not match the ring. It was not loaded."]);
      return;
    }
  }
  stopWalk();
  els.id.value = created.boundary.boundary_id;
  els.version.value = String(created.boundary.version);
  els.margin.value = String(created.boundary.warning_margin_m);
  state.loadedVersion = created.boundary.version;
  state.corners = created.boundary.ring.slice(0, -1).map((point) => window.L.latLng(point.lat, point.lon));
  state.closed = true;
  state.track = [];
  redraw();
  const bounds = window.L.latLngBounds(state.corners);
  map.fitBounds(bounds.pad(0.4));
  placeCollar(bounds.getCenter(), { record: false });
}

document.querySelector("#walk").addEventListener("click", () => {
  const created = currentBoundary();
  if (!created.ok) {
    showErrors(created.errors);
    return;
  }
  stopWalk();
  const walk = sampleWalk(created.boundary);
  let index = 0;
  state.walkTimer = window.setInterval(() => {
    const point = walk[index];
    placeCollar(window.L.latLng(point.lat, point.lon));
    index += 1;
    if (index >= walk.length) stopWalk();
  }, 700);
});

function stopWalk() {
  if (state.walkTimer) window.clearInterval(state.walkTimer);
  state.walkTimer = null;
}

document.querySelector("#stop-walk").addEventListener("click", stopWalk);
document.querySelector("#export-track").addEventListener("click", async () => {
  const created = currentBoundary();
  if (!created.ok || state.track.length === 0) {
    showErrors(created.ok ? ["Drop or walk the marker before exporting a track."] : created.errors);
    return;
  }
  const hashed = await withHash(created.boundary);
  const positions = state.track.map((point, index) => ({
    ...positionRecord({ nodeId: "collar-01", boundary: hashed, point }),
    step: index,
  }));
  download("collar-track.json", { kind: TRACK_KIND, schema: 1, positions });
});

for (const el of [els.id, els.version, els.margin, els.audioDone, els.pulseEnabled, els.pulseCount]) {
  el.addEventListener("input", refreshStatus);
}

const saved = window.localStorage.getItem(STORAGE_KEY);
if (saved) {
  try { await loadDocument(JSON.parse(saved)); } catch { /* keep the empty map */ }
}
