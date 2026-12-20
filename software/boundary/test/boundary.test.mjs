// Copyright 2026 Open Virtual Fence contributors
// SPDX-License-Identifier: LicenseRef-MITNC-1.0

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  acceptNextVersion,
  createBoundary,
  distanceToRingM,
  escapeLocked,
  gpsAccurateEnough,
  isMovingInward,
  positionRecord,
  reportIntervalS,
  sampleWalk,
  welfareDecision,
  withHash,
  zoneAt,
} from "../src/boundary.mjs";

const SQUARE = [
  { lon: 0, lat: 0 },
  { lon: 0.01, lat: 0 },
  { lon: 0.01, lat: 0.01 },
  { lon: 0, lat: 0.01 },
];

function squareBoundary(margin = 20) {
  const created = createBoundary({
    boundaryId: "example-ring",
    version: 1,
    warningMarginM: margin,
    ring: SQUARE,
  });
  assert.equal(created.ok, true, created.errors.join("; "));
  return created.boundary;
}

test("a square contains its center and excludes a point beyond the edge", () => {
  const boundary = squareBoundary();
  assert.equal(zoneAt({ lon: 0.005, lat: 0.005 }, boundary), "inside");
  assert.equal(zoneAt({ lon: 0.02, lat: 0.005 }, boundary), "outside");
});

test("a point just inside the edge is in the warning margin", () => {
  const boundary = squareBoundary(20);
  const near = { lon: 0.00005, lat: 0.005 };
  assert.equal(zoneAt(near, boundary), "warning");
  const meters = distanceToRingM(near, boundary.ring);
  assert.ok(meters > 5 && meters < 6, `expected about 5.6 m, got ${meters}`);
  assert.equal(zoneAt(near, squareBoundary(1)), "inside");
});

test("a self-crossing ring is rejected", () => {
  const created = createBoundary({
    boundaryId: "crossed",
    version: 1,
    warningMarginM: 10,
    ring: [
      { lon: 0, lat: 0 },
      { lon: 1, lat: 1 },
      { lon: 1, lat: 0 },
      { lon: 0, lat: 1 },
    ],
  });
  assert.equal(created.ok, false);
  assert.ok(created.errors.some((error) => error.includes("crosses")));
});

test("a replacement boundary must use a higher version", () => {
  assert.equal(acceptNextVersion(2, 3).ok, true);
  assert.equal(acceptNextVersion(2, 2).ok, false);
  assert.equal(acceptNextVersion(2, 1).ok, false);
});

test("the content hash changes when a corner moves and ignores key order", async () => {
  const boundary = squareBoundary();
  const hashed = await withHash(boundary);
  assert.equal(hashed.content_hash.length, 64);
  const moved = createBoundary({
    boundaryId: boundary.boundary_id,
    version: boundary.version,
    warningMarginM: boundary.warning_margin_m,
    ring: [
      { lon: 0, lat: 0 },
      { lon: 0.02, lat: 0 },
      { lon: 0.02, lat: 0.01 },
      { lon: 0, lat: 0.01 },
    ],
  });
  const movedHash = await withHash(moved.boundary);
  assert.notEqual(movedHash.content_hash, hashed.content_hash);
  const reordered = await withHash({
    ring: boundary.ring.map((point) => ({ lat: point.lat, lon: point.lon })),
    warning_margin_m: boundary.warning_margin_m,
    version: boundary.version,
    boundary_id: boundary.boundary_id,
  });
  assert.equal(reordered.content_hash, hashed.content_hash);
});

test("the pulse decision stays off unless every gate is open", () => {
  const quiet = welfareDecision({
    zone: "outside",
    gpsValid: true,
    boundaryValid: true,
    movingInward: false,
    audioCompleted: true,
    pulseEnabled: false,
    pulsesSinceReturn: 0,
  });
  assert.equal(quiet.audio, true);
  assert.equal(quiet.pulse, false);
  assert.ok(quiet.reasons.includes("pulse-output-off"));

  const allowed = welfareDecision({
    zone: "outside",
    gpsValid: true,
    boundaryValid: true,
    movingInward: false,
    audioCompleted: true,
    pulseEnabled: true,
    pulsesSinceReturn: 0,
  });
  assert.equal(allowed.pulse, true);

  const warning = welfareDecision({
    zone: "warning",
    gpsValid: true,
    boundaryValid: true,
    movingInward: false,
    audioCompleted: true,
    pulseEnabled: true,
    pulsesSinceReturn: 0,
  });
  assert.equal(warning.audio, true);
  assert.equal(warning.pulse, false);

  const returning = welfareDecision({
    zone: "outside",
    gpsValid: true,
    boundaryValid: true,
    movingInward: true,
    audioCompleted: true,
    pulseEnabled: true,
    pulsesSinceReturn: 0,
  });
  assert.equal(returning.audio, false);
  assert.equal(returning.pulse, false);

  const capped = welfareDecision({
    zone: "outside",
    gpsValid: true,
    boundaryValid: true,
    movingInward: false,
    audioCompleted: true,
    pulseEnabled: true,
    pulsesSinceReturn: 3,
  });
  assert.equal(capped.audio, false);
  assert.equal(capped.pulse, false);
  assert.ok(capped.reasons.includes("pulse-cap"));

  const raised = welfareDecision({
    zone: "outside",
    gpsValid: true,
    boundaryValid: true,
    movingInward: false,
    audioCompleted: true,
    pulseEnabled: true,
    pulsesSinceReturn: 3,
    pulseCap: 9,
  });
  assert.equal(raised.pulse, false);
  assert.ok(raised.reasons.includes("pulse-cap"));

  const lostFix = welfareDecision({
    zone: "outside",
    gpsValid: false,
    boundaryValid: true,
    movingInward: false,
    audioCompleted: true,
    pulseEnabled: true,
    pulsesSinceReturn: 0,
  });
  assert.equal(lostFix.pulse, false);
  assert.equal(lostFix.audio, false);
});

test("walking back toward the ring counts as a return", () => {
  const boundary = squareBoundary();
  const far = { lon: 0.03, lat: 0.005 };
  const nearer = { lon: 0.02, lat: 0.005 };
  assert.equal(zoneAt(far, boundary), "outside");
  assert.equal(isMovingInward(far, nearer, boundary), true);
  assert.equal(isMovingInward(nearer, far, boundary), false);
});

test("moving toward the edge from inside the warning margin is not a return", () => {
  const boundary = squareBoundary(20);
  const deeper = { lon: 0.00015, lat: 0.005 };
  const closerToEdge = { lon: 0.00005, lat: 0.005 };
  assert.equal(zoneAt(deeper, boundary), "warning");
  assert.equal(zoneAt(closerToEdge, boundary), "warning");
  assert.equal(isMovingInward(deeper, closerToEdge, boundary), false);
  assert.equal(isMovingInward(closerToEdge, deeper, boundary), true);
});

test("a sample walk leaves the ring and comes back", () => {
  const boundary = squareBoundary();
  const walk = sampleWalk(boundary);
  const zones = walk.map((point) => zoneAt(point, boundary));
  assert.equal(zones[0], "inside");
  assert.ok(zones.includes("outside"));
  assert.equal(zones[zones.length - 1], "inside");
});

test("reports slow down once the collar is well inside", () => {
  assert.equal(reportIntervalS("inside"), 900);
  assert.equal(reportIntervalS("warning"), 60);
  assert.equal(reportIntervalS("outside"), 60);
  assert.equal(reportIntervalS("invalid"), null);
});

test("the example file matches the hash of its ring", async () => {
  const raw = await readFile(new URL("../examples/boundary.example.json", import.meta.url), "utf8");
  const doc = JSON.parse(raw);
  const created = createBoundary({
    boundaryId: doc.boundary_id,
    version: doc.version,
    warningMarginM: doc.warning_margin_m,
    ring: doc.ring,
  });
  assert.equal(created.ok, true);
  const hashed = await withHash(created.boundary);
  assert.equal(hashed.content_hash, doc.content_hash);
  assert.equal(zoneAt({ lon: 0.005, lat: 0.005 }, created.boundary), "inside");
});

test("cues require a reported GPS error of 3.5 m or better", () => {
  assert.equal(gpsAccurateEnough(3.5), true);
  assert.equal(gpsAccurateEnough(3.6), false);
  assert.equal(gpsAccurateEnough(undefined), false);
  const poor = welfareDecision({
    zone: "outside",
    gpsValid: true,
    accuracyM: 4,
    boundaryValid: true,
    movingInward: false,
    audioCompleted: true,
    pulseEnabled: true,
    pulsesSinceReturn: 0,
  });
  assert.equal(poor.audio, false);
  assert.equal(poor.pulse, false);
  assert.ok(poor.reasons.includes("gps-invalid"));
});

test("three escape returns inside 24 hours lock cues", () => {
  const now = 1_000_000_000_000;
  const hour = 60 * 60 * 1000;
  assert.equal(escapeLocked([now - hour, now - 2 * hour], now), false);
  assert.equal(escapeLocked([now - hour, now - 2 * hour, now - 3 * hour], now), true);
  assert.equal(escapeLocked([now - 25 * hour, now - 26 * hour, now - 27 * hour], now), false);
  const locked = welfareDecision({
    zone: "outside",
    gpsValid: true,
    boundaryValid: true,
    movingInward: false,
    audioCompleted: true,
    pulseEnabled: true,
    pulsesSinceReturn: 0,
    enforcementLocked: true,
  });
  assert.equal(locked.audio, false);
  assert.equal(locked.pulse, false);
  assert.ok(locked.reasons.includes("escape-lockout"));
});

test("a position record is a different application from a boundary file", async () => {
  const hashed = await withHash(squareBoundary());
  const record = positionRecord({
    nodeId: "collar-01",
    boundary: hashed,
    point: { lon: 0.005, lat: 0.005 },
  });
  assert.equal(record.app, "collar-position");
  assert.equal(record.boundary_version, 1);
  assert.equal(record.boundary_hash, hashed.content_hash);
  assert.notEqual(record.app, hashed.kind);
});
