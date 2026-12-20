// Copyright 2026 Open Virtual Fence contributors
// SPDX-License-Identifier: LicenseRef-MITNC-1.0

/**
 * LoRa packet duration from the symbol-time formula in Semtech's
 * SX1276/77/78/79 datasheet, section 4.1.1.7. SX126x uses the same
 * symbol timing. This is arithmetic, not a measured airtime.
 *
 * `cr` uses the datasheet's 1..4 code: 1 is coding rate 4/5.
 */
export function loraTimeMs({
  payloadBytes,
  sf = 7,
  bandwidthHz = 125000,
  cr = 1,
  preambleSymbols = 8,
  crc = true,
  explicitHeader = true,
}) {
  if (!Number.isInteger(payloadBytes) || payloadBytes < 0) {
    throw new Error("payloadBytes must be a non-negative integer");
  }
  if (!Number.isInteger(sf) || sf < 6 || sf > 12) {
    throw new Error("sf must be an integer from 6 to 12");
  }
  if (!(bandwidthHz > 0)) {
    throw new Error("bandwidthHz must be positive");
  }
  if (!Number.isInteger(cr) || cr < 1 || cr > 4) {
    throw new Error("cr must be an integer from 1 to 4");
  }

  const tSymbol = 2 ** sf / bandwidthHz;
  const lowDataRateOptimize = tSymbol > 0.016 ? 1 : 0;
  const headerFlag = explicitHeader ? 0 : 1;
  const crcFlag = crc ? 1 : 0;
  const denominator = 4 * (sf - 2 * lowDataRateOptimize);
  if (denominator <= 0) {
    throw new Error("spreading factor is too low for the low-data-rate setting");
  }
  const numerator = 8 * payloadBytes - 4 * sf + 28 + 16 * crcFlag - 20 * headerFlag;
  const payloadSymbols = 8 + Math.max(Math.ceil(numerator / denominator) * (cr + 4), 0);
  const seconds = (preambleSymbols + 4.25 + payloadSymbols) * tSymbol;
  return seconds * 1000;
}

/** Planning size for one collar position. Not a frozen radio frame. */
export const POSITION_PLANNING_BYTES = 48;
