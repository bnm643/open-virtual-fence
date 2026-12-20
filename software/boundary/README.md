<!-- SPDX-License-Identifier: LicenseRef-MITNC-1.0 -->

# Boundary editor

A local page for drawing a closed ring, versioning it, and exporting JSON. A draggable marker stands in for a collar. The page prints whether that point is inside, in the warning margin, or outside, and it runs the cue rules. It does not play audio through hardware, and it has no stimulus output.

## Run the checks

```bash
node --test
```

Node 22 or newer. No packages to install.

## Open the page

From this directory:

```bash
python3 -m http.server 8765
```

Then open the `web/` path on port 8765 in a browser on the same computer. The page loads Leaflet and map tiles from the network. Those tiles draw their own labels. The source does not name a site.

Click to add corners. Close the ring. Export writes `boundary.json`. Import reads a file of the same kind. "Load example" fetches `examples/boundary.example.json`, a synthetic square, not a site. "Play a sample walk" moves the marker out and back. "Export marker track" writes positions only after the marker has moved.

The browser keeps the last closed ring in local storage under `olf-boundary-v1`. Clearing the page storage removes it. Export is the copy you keep.

`content_hash` covers the id, version, warning margin, and ring. It does not cover the `note` field.

## What the export is

`kind` is `virtual-fence-boundary`. Corners are `{ "lat", "lon" }` objects, longitude and latitude in degrees, first point repeated at the end. A later radio frame can carry the same ring in a shorter binary form. That frame is not in this directory.
