// Copyright 2026 Open Virtual Fence contributors
// SPDX-License-Identifier: LicenseRef-MITNC-1.0

const EARTH_RADIUS_M = 6371000;
const COORD_DECIMALS = 7;

export const KIND = "virtual-fence-boundary";
export const TRACK_KIND = "virtual-fence-track";
export const POSITION_APP = "collar-position";
export const SCHEMA = 1;
export const MIN_AUDIO_S = 5;
export const MAX_AUDIO_S = 20;
export const DEFAULT_PULSE_CAP = 3;
export const GPS_ACCURACY_MAX_M = 3.5;
export const ESCAPE_CYCLE_LIMIT = 3;
export const ESCAPE_CYCLE_WINDOW_MS = 24 * 60 * 60 * 1000;
export const DEFAULT_WARNING_MARGIN_M = 20;
export const QUIET_INTERVAL_S = 15 * 60;
export const ACTIVE_INTERVAL_S = 60;

const ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,31}$/;

export function roundCoord(value) {
  const factor = 10 ** COORD_DECIMALS;
  return Math.round(Number(value) * factor) / factor;
}

export function normalizeRing(ring) {
  if (!Array.isArray(ring)) return [];
  const points = [];
  for (const point of ring) {
    if (!point || typeof point !== "object") continue;
    points.push({
      lat: roundCoord(point.lat),
      lon: roundCoord(point.lon),
    });
  }
  if (points.length === 0) return points;
  const first = points[0];
  const last = points[points.length - 1];
  if (first.lon !== last.lon || first.lat !== last.lat) {
    points.push({ lat: first.lat, lon: first.lon });
  }
  return points;
}

function finitePoint(point) {
  return Number.isFinite(point.lon) && Number.isFinite(point.lat);
}

function inRange(point) {
  return point.lon >= -180 && point.lon <= 180 && point.lat >= -90 && point.lat <= 90;
}

function samePoint(a, b) {
  return a.lon === b.lon && a.lat === b.lat;
}

function orient(a, b, c) {
  return (b.lon - a.lon) * (c.lat - a.lat) - (b.lat - a.lat) * (c.lon - a.lon);
}

function segmentsProperlyIntersect(a, b, c, d) {
  const o1 = orient(a, b, c);
  const o2 = orient(a, b, d);
  const o3 = orient(c, d, a);
  const o4 = orient(c, d, b);
  if (o1 === 0 || o2 === 0 || o3 === 0 || o4 === 0) return false;
  return o1 > 0 !== o2 > 0 && o3 > 0 !== o4 > 0;
}

export function validateRing(ring) {
  const errors = [];
  if (!Array.isArray(ring) || ring.length < 3) {
    return { ok: false, errors: ["A ring needs at least three corners."], ring: [] };
  }
  const closed = normalizeRing(ring);
  if (closed.length < 4) {
    return { ok: false, errors: ["A ring needs at least three distinct corners."], ring: closed };
  }
  for (const point of closed) {
    if (!finitePoint(point)) {
      errors.push("Every corner needs a finite longitude and latitude.");
      break;
    }
    if (!inRange(point)) {
      errors.push("A corner is outside the longitude or latitude range.");
      break;
    }
  }
  for (let i = 1; i < closed.length - 1; i += 1) {
    if (samePoint(closed[i - 1], closed[i])) {
      errors.push("Remove a repeated corner.");
      break;
    }
  }
  const unique = closed.length - 1;
  if (unique < 3) errors.push("A ring needs at least three distinct corners.");
  let crossed = false;
  for (let i = 0; i < unique && !crossed; i += 1) {
    for (let j = i + 1; j < unique; j += 1) {
      const adjacent = j === i + 1 || (i === 0 && j === unique - 1);
      if (adjacent) continue;
      const a = closed[i];
      const b = closed[i + 1];
      const c = closed[j];
      const d = closed[j + 1];
      if (segmentsProperlyIntersect(a, b, c, d)) {
        errors.push("The ring crosses itself.");
        crossed = true;
        break;
      }
    }
  }
  return { ok: errors.length === 0, errors, ring: closed };
}

function sortValue(value) {
  if (Array.isArray(value)) return value.map(sortValue);
  if (value && typeof value === "object") {
    const out = {};
    for (const key of Object.keys(value).sort()) out[key] = sortValue(value[key]);
    return out;
  }
  return value;
}

export function canonicalJson(value) {
  return JSON.stringify(sortValue(value));
}

export function canonicalBody(doc) {
  const ring = normalizeRing(doc.ring);
  return {
    boundary_id: doc.boundary_id,
    kind: KIND,
    ring,
    schema: SCHEMA,
    version: doc.version,
    warning_margin_m: doc.warning_margin_m,
  };
}

export async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function withHash(doc) {
  const body = canonicalBody(doc);
  const contentHash = await sha256Hex(canonicalJson(body));
  return { ...body, content_hash: contentHash };
}

export function createBoundary({ boundaryId, version, warningMarginM, ring }) {
  const errors = [];
  if (typeof boundaryId !== "string" || !ID_PATTERN.test(boundaryId)) {
    errors.push("Use a short id of letters, numbers, and hyphens.");
  }
  if (!Number.isInteger(version) || version < 1) {
    errors.push("Version must be a whole number starting at 1.");
  }
  if (typeof warningMarginM !== "number" || !Number.isFinite(warningMarginM)) {
    errors.push("Warning margin must be a number of meters.");
  } else if (warningMarginM < 0 || warningMarginM > 500) {
    errors.push("Warning margin must be from 0 to 500 meters.");
  }
  const ringCheck = validateRing(ring);
  errors.push(...ringCheck.errors);
  if (errors.length > 0) {
    return { ok: false, errors, boundary: null };
  }
  return {
    ok: true,
    errors: [],
    boundary: {
      kind: KIND,
      schema: SCHEMA,
      boundary_id: boundaryId,
      version,
      warning_margin_m: warningMarginM,
      ring: ringCheck.ring,
    },
  };
}

export function acceptNextVersion(currentVersion, nextVersion) {
  if (!Number.isInteger(nextVersion) || nextVersion < 1) {
    return { ok: false, errors: ["Version must be a whole number starting at 1."] };
  }
  if (Number.isInteger(currentVersion) && nextVersion <= currentVersion) {
    return { ok: false, errors: ["A new boundary needs a higher version. The current one stays in force."] };
  }
  return { ok: true, errors: [] };
}

export function pointInRing(point, ring) {
  const closed = normalizeRing(ring);
  const unique = closed.slice(0, -1);
  let inside = false;
  for (let i = 0, j = unique.length - 1; i < unique.length; j = i, i += 1) {
    const a = unique[i];
    const b = unique[j];
    const crosses = a.lat > point.lat !== b.lat > point.lat
      && point.lon < ((b.lon - a.lon) * (point.lat - a.lat)) / (b.lat - a.lat) + a.lon;
    if (crosses) inside = !inside;
  }
  return inside;
}

function toLocalMeters(point, origin) {
  const lat0 = (origin.lat * Math.PI) / 180;
  return {
    x: ((point.lon - origin.lon) * Math.PI / 180) * Math.cos(lat0) * EARTH_RADIUS_M,
    y: ((point.lat - origin.lat) * Math.PI / 180) * EARTH_RADIUS_M,
  };
}

function distancePointToSegmentM(point, start, end) {
  const p = toLocalMeters(point, start);
  const q = toLocalMeters(end, start);
  const lengthSquared = q.x * q.x + q.y * q.y;
  if (lengthSquared === 0) return Math.hypot(p.x, p.y);
  const t = Math.max(0, Math.min(1, (p.x * q.x + p.y * q.y) / lengthSquared));
  return Math.hypot(p.x - q.x * t, p.y - q.y * t);
}

/** Equirectangular distance to the nearest edge. A paddock-scale approximation, not a survey. */
export function distanceToRingM(point, ring) {
  const closed = normalizeRing(ring);
  let best = Infinity;
  for (let i = 0; i < closed.length - 1; i += 1) {
    best = Math.min(best, distancePointToSegmentM(point, closed[i], closed[i + 1]));
  }
  return best;
}

export function zoneAt(point, boundary) {
  if (!point || !finitePoint(point) || !inRange(point)) return "invalid";
  const ringCheck = validateRing(boundary?.ring);
  if (!ringCheck.ok) return "invalid";
  if (!pointInRing(point, ringCheck.ring)) return "outside";
  const margin = Number(boundary.warning_margin_m);
  if (margin > 0 && distanceToRingM(point, ringCheck.ring) <= margin) return "warning";
  return "inside";
}

export function isMovingInward(previous, current, boundary) {
  if (!previous || !current) return false;
  const previousZone = zoneAt(previous, boundary);
  const currentZone = zoneAt(current, boundary);
  if (currentZone === "invalid" || previousZone === "invalid") return false;
  const depth = { outside: 0, warning: 1, inside: 2 };
  if (depth[currentZone] > depth[previousZone]) return true;
  const previousDistance = distanceToRingM(previous, boundary.ring);
  const currentDistance = distanceToRingM(current, boundary.ring);
  if (currentZone === "outside" && previousZone === "outside") {
    return currentDistance < previousDistance;
  }
  if (currentZone === previousZone && (currentZone === "warning" || currentZone === "inside")) {
    return currentDistance > previousDistance;
  }
  return false;
}

/** Cues require a fix whose reported error is 3.5 m or better. A missing accuracy figure fails closed. */
export function gpsAccurateEnough(accuracyM) {
  return typeof accuracyM === "number" && Number.isFinite(accuracyM) && accuracyM <= GPS_ACCURACY_MAX_M;
}

/**
 * Three escape-and-return times inside 24 hours lock cues until a person re-arms.
 * `returnTimesMs` are the times the animal came back inside after an escape.
 */
export function escapeLocked(returnTimesMs, nowMs) {
  if (!Array.isArray(returnTimesMs) || !Number.isFinite(nowMs)) return true;
  const recent = returnTimesMs.filter((time) => Number.isFinite(time) && time <= nowMs && nowMs - time <= ESCAPE_CYCLE_WINDOW_MS);
  return recent.length >= ESCAPE_CYCLE_LIMIT;
}

/**
 * Cue gate. `pulse` can be true only when every safety condition holds.
 * The editor defaults `pulseEnabled` to false, and this repository wires no output.
 */
export function welfareDecision(state) {
  const reasons = [];
  const zone = state.zone;
  const requestedCap = Number.isInteger(state.pulseCap) ? state.pulseCap : DEFAULT_PULSE_CAP;
  const pulseCap = Math.min(DEFAULT_PULSE_CAP, Math.max(0, requestedCap));
  const accuracyOk = state.accuracyM === undefined ? state.gpsValid : gpsAccurateEnough(state.accuracyM);
  const gpsOk = Boolean(state.gpsValid) && accuracyOk;
  const cuesBlocked = !gpsOk
    || !state.boundaryValid
    || state.movingInward
    || state.enforcementLocked
    || zone === "inside"
    || zone === "invalid"
    || state.pulsesSinceReturn >= pulseCap;

  if (!gpsOk) reasons.push("gps-invalid");
  if (state.enforcementLocked) reasons.push("escape-lockout");
  if (!state.boundaryValid) reasons.push("boundary-invalid");
  if (state.movingInward) reasons.push("return-path");
  if (zone === "inside") reasons.push("inside");
  if (zone === "invalid") reasons.push("zone-invalid");
  if (state.pulsesSinceReturn >= pulseCap) reasons.push("pulse-cap");

  let audio = false;
  let pulse = false;
  if (!cuesBlocked && (zone === "warning" || zone === "outside")) audio = true;
  if (!cuesBlocked && zone === "outside" && state.audioCompleted && state.pulseEnabled) {
    pulse = true;
  }
  if (!state.pulseEnabled) reasons.push("pulse-output-off");
  if (audio && !state.audioCompleted) reasons.push("audio-not-finished");
  if (pulse) reasons.push("pulse-allowed");
  else if (audio) reasons.push("audio-only");
  else reasons.push("quiet");
  return { audio, pulse, reasons };
}

export function reportIntervalS(zone) {
  if (zone === "warning" || zone === "outside") return ACTIVE_INTERVAL_S;
  if (zone === "inside") return QUIET_INTERVAL_S;
  return null;
}

export function centroid(ring) {
  const unique = normalizeRing(ring).slice(0, -1);
  const count = unique.length || 1;
  return {
    lon: unique.reduce((sum, point) => sum + point.lon, 0) / count,
    lat: unique.reduce((sum, point) => sum + point.lat, 0) / count,
  };
}

export function sampleWalk(boundary) {
  const ring = normalizeRing(boundary.ring);
  const center = centroid(ring);
  const edge = {
    lon: (ring[0].lon + ring[1].lon) / 2,
    lat: (ring[0].lat + ring[1].lat) / 2,
  };
  const outward = {
    lon: edge.lon + (edge.lon - center.lon),
    lat: edge.lat + (edge.lat - center.lat),
  };
  const steps = 6;
  const going = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    going.push({
      lon: center.lon + (outward.lon - center.lon) * t,
      lat: center.lat + (outward.lat - center.lat) * t,
    });
  }
  const returning = going.slice(0, -1).reverse();
  return going.concat(returning);
}

export function positionRecord({ nodeId, boundary, point, batteryMv = null, audioCount = 0, pulseCount = 0 }) {
  return {
    app: POSITION_APP,
    schema: SCHEMA,
    node_id: nodeId,
    boundary_id: boundary.boundary_id,
    boundary_version: boundary.version,
    boundary_hash: boundary.content_hash ?? null,
    lon: roundCoord(point.lon),
    lat: roundCoord(point.lat),
    battery_mv: batteryMv,
    audio_count: audioCount,
    pulse_count: pulseCount,
  };
}
