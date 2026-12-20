// Copyright 2026 Open Virtual Fence contributors
// SPDX-License-Identifier: LicenseRef-MITNC-1.0

import assert from "node:assert/strict";
import test from "node:test";
import { POSITION_PLANNING_BYTES, loraTimeMs } from "../src/airtime.mjs";

test("a 48-byte planning packet at SF7 and 125 kHz is 97.536 ms", () => {
  const ms = loraTimeMs({ payloadBytes: POSITION_PLANNING_BYTES });
  assert.ok(Math.abs(ms - 97.536) < 0.001);
});

test("the datasheet formula locks a 112-byte check packet at 189.696 ms", () => {
  const ms = loraTimeMs({ payloadBytes: 112 });
  assert.ok(Math.abs(ms - 189.696) < 0.001);
});

test("a slower spreading factor keeps the radio on longer", () => {
  const fast = loraTimeMs({ payloadBytes: POSITION_PLANNING_BYTES, sf: 7 });
  const slow = loraTimeMs({ payloadBytes: POSITION_PLANNING_BYTES, sf: 9 });
  assert.ok(slow > fast * 2);
});
