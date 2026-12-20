<!-- SPDX-License-Identifier: LicenseRef-MITNC-1.0 -->

# Open Virtual Fence

A design for a low-cost virtual fence: collars that keep livestock inside a polygon, one LoRa uplink, and a local app for drawing that polygon and reading positions.

This repository holds the design and a boundary editor. It is not firmware, not a radio you can flash, and not a collar to put on an animal. It does not include a stimulus circuit. The audio path is the only cue this repository discusses for a build. A pulse stays off until a separate welfare review.

The editor runs on one computer. Boundaries and tracks stay in that browser until you export a file.

## Two paths

**Stage 0–2, the bench prototype.** Draw and export a boundary in `software/boundary`. Then, optionally, power a Heltec Wireless Tracker V2 over USB and confirm a GNSS fix and a short LoRa packet. A person may carry the board. Nothing is strapped to an animal, and no pulse pin is connected.

**Field v1.** A collar that stays on an animal is a different build. The closest open base is [open-pasture/opencollar](https://github.com/open-pasture/opencollar). Its notice, read on 2026-12-20, puts firmware, scripts, and the device protocol under Apache-2.0, hardware and CAD under CERN-OHL-W-2.0, and docs under CC BY 4.0. A field collar that starts from that project should swap a per-collar cellular radio for a star LoRa or LoRaWAN Class A link to one gateway, with Starlink or cellular as the gateway backhaul. Modified OpenCollar hardware files stay under CERN-OHL-W-2.0. Modified upstream firmware keeps its Apache-2.0 notices.

## Run the editor

```bash
cd software/boundary
node --test
python3 -m http.server 8765
```

Open the `web/` path on port 8765 in a browser on the same computer. Click to add corners, close the ring, and export `boundary.json`. The tests check the polygon, the version rule, the cue gate, the 3.5 m GPS accuracy gate, the 24-hour escape lockout, and the LoRa time formula. They do not measure a radio or a GPS fix.

## Welfare stance

Sound comes first. A pulse is a last resort, and this repository does not build one. Cues stop when the GPS error is worse than 3.5 m, when the animal is walking back inside, after three pulses on one crossing, and after three escape-and-return cycles in 24 hours. A lockout stays until a person re-arms that collar. The animal can always walk back in without a cue. Details and sources are in [the design](docs/design.md).

## License

Original documentation and the `software/boundary` code in this repository are under the MIT + NO CLAUDE License (`MITNC-1.0`). See [LICENSE](LICENSE). The copyright line is `Copyright (c) 2026 Contributors`.

Third-party work keeps its own license. This repository does not include OpenCollar, OpenFence, or the public repository named open-irrigation-node. If you fork OpenCollar, keep CERN-OHL-W-2.0 on modified hardware files and keep Apache-2.0 notices on modified upstream firmware. See [NOTICE](NOTICE).
