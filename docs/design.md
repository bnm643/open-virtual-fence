<!-- SPDX-License-Identifier: LicenseRef-MITNC-1.0 -->

# Design

Open Virtual Fence is a virtual fence built from boards you can buy, not from a custom circuit. A collar knows a polygon. It warns with sound as an animal nears the edge, and a mild electric pulse is only a last resort, behind the limits in the welfare section. Collars talk on a LoRa link. One uplink, either a Starlink terminal or a cellular modem, carries boundaries down and positions up. The software job is to draw the polygon, version it, and show where the collars are.

Nothing in this repository is a finished collar. The first build is the editor in `software/boundary`. It does not need an animal, a radio, or a stimulus part.

This is not a certified fence, not a radio approval, and not veterinary advice. Laws for radio and for electronic collars differ by country. Read the rules that apply where you would operate, before any animal wears anything.

## System

```mermaid
flowchart LR
  app["Local boundary editor"]
  gw["One gateway"]
  up["Uplink: existing network, cellular, or Starlink"]
  relay["Powered relay, only if a walk test needs it"]
  collar["Collar: GNSS, LoRa, audio, pulse locked off"]

  app -->|"versioned boundary file"| gw
  gw --> up
  collar -->|"position, while awake"| gw
  collar -->|"position, while awake"| relay
  relay --> gw
  gw -->|"boundary version and corners"| collar
```

The collar enforces the boundary it already stores. The uplink is for new boundaries and for a log of positions. A missing uplink does not turn the pulse on, and it does not erase the last valid ring.

A low-cost irrigation meter can share this radio plan and this one uplink. Meter packets and collar packets are different documents. The gateway stores both. It must not read a collar position as a water reading, or a water reading as a fence.

## Collar hardware

The collar concept is one board that already has the microcontroller, the LoRa radio, a GNSS receiver, an antenna, USB power, and a battery connector. Add a protected single-cell lithium battery with the matching plug, a small sounder later, and, only after a separate welfare review, a commercial containment module. Do not design a high-voltage stage for this project. This repository does not contain one, and it should not grow one.

### Candidate parts

Prices are what the cited page showed. They move. Shipping, tax, a battery, and a SIM are not in the figures.

| Part | Job | Price and source | Read on |
| --- | --- | --- | --- |
| Heltec Wireless Tracker V2 | Collar. ESP32-S3, SX1262 LoRa, UC6580 GNSS, USB-C, charger, spring LoRa antenna and battery lead in the box | $27.90, shown beside $30.90, on the [Heltec product page](https://heltec.org/project/wireless-tracker-v2/) | 2026-12-08 |
| Heltec Wireless Tracker, older board | Same class of board. The page marks it phaseout and not for a new design | $23.90, shown beside $25.90, on the [older product page](https://heltec.org/project/wireless-tracker/) | 2026-12-08 |
| Heltec WiFi LoRa 32 V3 | Gateway radio. No GNSS. Wi-Fi on the same board can post packets if a network is already there | $17.90, attributed to the Heltec store by [Meshfield's device table](https://meshfield.site/devices/). This design did not reopen the Heltec page that day | Meshfield date 2026-11-27 |
| LilyGO T-Beam Supreme | Alternate collar board if you want a different all-in-one | $37.12 and sold out on the [LilyGO store](https://lilygo.cc/products/t-beam-supreme). Meshfield's table describes it as an ESP32-S3 board with GNSS and lists $40.35 on 2026-11-05. The store excerpt read here did not include a full GNSS line. Confirm the listing before buying | 2026-12-08 |
| LilyGO T-A7670E/G/SA R2 | Cellular uplink. Cat-1 modem, ESP32, LTE antenna in the box. Battery and SIM are not included. Loose pin strips are in the box | $32.89 and sold out on the [LilyGO store](https://lilygo.cc/products/t-sim-a7670e) | 2026-12-08 |
| Starlink Mini | The satellite uplink, when that is the site's only path to a network | Kit $99, page text "typically $249". Roam service from $55. [Roam page](https://starlink.com/us/roam). Average power 25–40 W, input 12–48 V at 60 W, from the [Mini specification sheet](https://starlink.com/public-files/specification_sheet_mini.pdf) | 2026-12-08 for the price page. The sheet was not given a separate fetch date beyond the file that states those watts |

A protected Li-ion or LiPo cell with an SH1.25-2 plug fits the tracker connector. Cell price was not checked. Use a protected cell. A piezo or a small speaker module, for the audio cue, was not priced. Buy it only when you are ready to attach a sounder, which is after the editor is useful and after the board's pin headers are fitted.

The V2 packing list is the board, one spring LoRa antenna, one battery connector lead, and two pin headers. The headers are separate parts, so they are not already soldered. The software prototype needs none of that soldering. USB-C is enough to power and program the board. The on-board GNSS antenna is the default. Heltec's own notes say a fix needs open sky, that a window is not enough, and that the screen side faces the sky. Moving a resistor to use an external GNSS antenna is a later change. Skip it for the first radio.

The V2 page lists maximum transmit power of 28±1 dBm and maximum receive sensitivity of −134 dBm. The sensitivity line does not name a spreading factor. The 28 dBm figure is what the hardware can do. It is not permission to use it. Use the lowest power a walk test still hears, and stay inside the radio rules and any module grant where you operate. This design is not a grant and not a compliance test.

The spring antenna's tuned band was not printed in the packing list. The board's stated LoRa span is 863–928 MHz. Confirm you are ordering the antenna cut for the band you are allowed to use.

The ESP32-S3 is the right chip for this first board because the radio, GNSS, antenna, and charger are already on it. It is a poor chip for a collar that should sleep for a season on one cell. Board sleep current was not measured. Keep the Heltec Wireless Tracker V2 as the solderless Stage 1–2 bench board. A field collar is a different parts list, below.

## Field collar

Stage 0–2 is the bench path: the boundary editor, then a Heltec Wireless Tracker V2 on USB. A collar that stays on an animal is field v1, and this repository does not ship that collar.

The closest open base is [open-pasture/opencollar](https://github.com/open-pasture/opencollar). Its [notice](https://github.com/open-pasture/opencollar/blob/main/NOTICE), read on 2026-12-20, assigns firmware, scripts, and the device protocol to Apache-2.0, hardware and CAD to CERN-OHL-W-2.0, and docs to CC BY 4.0. Start from that project for a field collar. Where the design uses one gateway and a Starlink or cellular backhaul, replace a per-collar cellular radio with a star LoRa or LoRaWAN link. Modified hardware files from that project stay under CERN-OHL-W-2.0. Modified upstream firmware keeps its Apache-2.0 notices. This repository's MITNC-1.0 license does not relicense those files. Do not copy OpenCollar sources into this tree.

### Field radio and processor

Use a star: each collar talks to one elevated gateway. LoRaWAN Class A fits a collar, because the collar transmits and then opens a short receive window, and sleeps otherwise. A collar that stays in receive to relay for other collars spends receive current the whole time. Treat collar-to-collar relay as an optional fallback, off unless a walk test and a current measurement say it is worth it. A powered relay, or a better gateway site, is the first fix for a hollow.

An outdoor 8-channel gateway is the field example. The RAK WisGate Edge Prime v2 (RAK7240V2, or RAK7240CV2 with LTE) is an 8-channel outdoor LoRaWAN gateway. The [RAK datasheet](https://docs.rakwireless.com/product-categories/wisgate/rak7240v2/datasheet/) lists US915 among its bands, IP65, and typical power of 12 W. That 12 W figure is the gateway, not the collar. Backhaul is Starlink or cellular, as in the uplink section. A price for this gateway was not opened for this update.

Field v1 radio and processor, as a design choice rather than a measured board:

- STM32WLE5, as in the RAK3172 module. The [RAK3172 datasheet](https://docs.rakwireless.com/product-categories/wisduo/rak3172-module/datasheet/) lists STM32WLE5, LoRaWAN Class A, and 1.69 µA sleep for the base module.
- Or nRF52840 plus SX1262, which is the split OpenCollar describes for its LoRa collar.
- GNSS: u-blox MAX-M10S with a 25 mm patch antenna on the top of the housing. GNSS current while a fix is taken dominates the microcontroller's microamp sleep. That is why the fix interval matters more than shaving the sleep current of the radio chip.

### Battery, solar, and enclosure

Battery: two 26650 LiFePO4 cells. OpenCollar's published target is about 22 Wh for that pair. Two 3.2 V cells at 3.3 Ah are about 21 Wh. LiFePO4 is the chemistry for a pack that sits in summer sun. A 2,000-cycle life was not confirmed. One 26650 LiFePO4 sheet checked for this update specified 1,000 cycles to 80% of nominal capacity, and discharge from −20 °C to 60 °C ([cell sheet](https://batteryspace.com/prod-specs/2385.pdf)). Capacity in the cold was not measured here.

Charging below 0 °C is forbidden. Fit a cell thermistor and a charger that suspends charge at or below 0 °C in hardware, not only in firmware. The BQ25798 is one example: its datasheet suspends charge when the thermistor crosses the 0 °C comparator, provided the thermistor is actually fitted ([BQ25798 datasheet](https://www.ti.com/lit/ds/symlink/bq25798.pdf)). A bypassed thermistor input defeats that cutoff. Discharge may continue below 0 °C, down to the cell's −20 °C discharge rating, with less capacity.

Solar: rigid monocrystalline panels under an ETFE laminate, on the sloped faces of the top housing. OpenCollar's published target is two ETFE panels totaling about 1.5 W. Do not use glass. Do not wrap a flexible panel around the strap: it flexes, rubs on posts and bunks, and holds mud.

Enclosure: a low-profile rigid top pod, O-ring gasketed and serviceable, in ASA, PA12, or PC, with an IP67 target. The pod holds the GNSS patch, the solar panels, and the board. A bottom counterweight keeps the pod skyward. Soft material is for the strap and padding only. Include a breakaway. A December 2025 extension comparison of commercial collars lists cattle breakaway figures from about 440 lb to 750 lb, and a sheep or goat breakaway of about 220 lb ([az2175 PDF](https://rangelandsgateway.org/sites/default/files/2026-01/az2175.pdf)). Those are vendor figures reported by that comparison, not tests run here.

Electrodes, for a later reviewed collar only: bare stainless chain, which the same comparison lists on three of the four commercial systems, and which also sets the fit length. Blunt or spring stainless probes are the other option. Do not use conductive poly braid; a plastic braid surface makes coat contact unreliable. This repository stays audio-only. It has no stimulus schematic, and it should not gain one before a formal welfare review.

## Radio shared with a meter node

The public repository named open-irrigation-node is a meter and ditch-flow node: a sensor wakes, sends one small packet, and sleeps. This fence can share a gateway and a backhaul with that project without using that project's packet, signature, or water calculations. Those stay in that project.

Field v1 uses a star. Collars and meter nodes transmit to one gateway and sleep. They do not listen for each other. The bench prototype may use one private LoRa channel, spreading factor 7, bandwidth 125 kHz, coding rate 4/5, explicit header, physical-layer CRC on, and an 8-symbol preamble, because two Heltec boards can share that channel without a LoRaWAN gateway. Animal positions do not belong on a public chat channel. Pick a frequency that is legal at the site and write it next to the gateway. This design does not choose the frequency for you.

The gateway's path onto a network is, in order: a network that is already at the site, then a cellular modem that is powered down between posts, then a Starlink terminal when that terminal is the site uplink and its power is already solved.

Tell the packets apart with an application name. This project uses `virtual-fence-boundary` for a ring file and `collar-position` for a fix. A meter reading keeps its own format. A shared gateway that does not recognize the name stores the bytes and does not interpret them.

A 48-byte planning budget for one position report is **97.5 ms** on air at the settings above (97.536 ms in the unit test). That size is a budget, not a frozen frame. The arithmetic is the symbol-time formula in Semtech's SX1276/77/78/79 datasheet, section 4.1.1.7. The PDF was not re-downloaded for this design. SX126x uses the same symbol timing. The test also locks a 112-byte formula check at 189.696 ms so the arithmetic stays honest. This project does not send that 112-byte packet. Nothing here was measured on a radio.

## Mesh, sleep, and how data moves

The field link is a star, not an always-listening mesh. A collar that stays in receive to forward other collars draws receive current, on the order of milliamps, for as long as it listens. Sleep is measured in microamps. That gap is why collars are not routers.

Plan coverage by walking a test board, in a hand, from the places animals would stand. If the gateway hears those places, do not add a relay. If a hollow is silent, raise or move the gateway, or add one powered relay that can hear both the hollow and the gateway. A collar-to-collar relay is an optional fallback only: one packet, one hop, and only while that collar is already awake. It stays off until a current measurement says the cost is acceptable.

### Sleep

Planning schedule, not a measured life:

| Zone | GNSS and radio | Report interval |
| --- | --- | --- |
| Well inside | Off between fixes | 15 minutes |
| Warning margin or outside | Off between fixes, then a short listen | 60 seconds |
| No fix, or no valid boundary | Stay quiet. Do not cue | 15 minutes, position only if a fix exists |

After a transmission the collar listens briefly for a boundary beacon, then sleeps. It does not listen all the time. A random wait of up to a few seconds before transmitting is a reasonable way to keep a group from talking at once. That wait was not tested on air. Twenty collars at about 98 ms each, once a minute, is still a small fraction of the channel if they do not pile up. Treat that as arithmetic, then count collisions on a bench before trusting it.

The 15-minute quiet interval is the same order of magnitude as a meter that reports a few times an hour, so the two can share a channel. Shorten a collar's interval only while it is near or beyond the edge.

### Boundaries down

1. Draw the ring in the local editor and export the file. The file carries an integer version and a content hash.
2. Copy the file to the computer that serves the gateway. There is no account and no hosted service in this design.
3. The gateway announces the version and the hash.
4. A collar that already has that hash does nothing.
5. A collar that does not, and that hears the gateway, takes the corners in pieces and checks the hash.
6. The previous ring stays in force until the new hash matches.
7. The same version with a different hash is a conflict. Keep the old ring.
8. A lower version is ignored.
9. A collar that has never stored a valid ring may report position. It does not cue.
10. A collar that cannot hear the gateway keeps enforcing the last valid ring.

On the air, send the hash, the version, and the corners. Do not send the editor's JSON text. A compact form is integer microdegrees for each corner, split across packets, each packet naming the hash, the index, and the count. The editor's JSON is the archive. The air form is not implemented.

### Positions up

A position record names the application `collar-position`, the collar id, the boundary version and hash the collar is enforcing, latitude, longitude, battery if known, and the audio count and pulse count since the collar last returned inside. Those counts are how a person sees whether an animal is still learning or is receiving too many cues. The gateway appends records to a log. The editor can import a track file of the same shape. The app in this repository does not open a network socket.

## Uplink box

One box hears LoRa and, when it has something to send, reaches a network. Collars do not each carry a cellular modem.

Put the gateway where a walk test shows it can hear the collars, and where power or an existing network is easiest. A second gateway is reasonable if animals use two areas that cannot hear one box. Deduplicate on collar id plus a counter. This design does not define that counter yet.

**Existing network.** A Heltec WiFi LoRa 32 V3 can post over its own Wi-Fi if a router is already up, including a router behind a Starlink terminal someone already runs. This is the cheapest uplink. No modem.

**Cellular.** Use it where that Wi-Fi does not exist and a carrier actually serves the site. Confirm the bands before buying. The T-A7670 board above is Cat-1, which is simple and includes an antenna, and it costs more energy than an LTE-M or NB-IoT modem that can sit powered down for a long time. Prefer LTE-M or NB-IoT where the carrier offers it. This design did not open a current price for a specific LTE-M board. Whichever modem you use, power it down between posts. A collar log is not a reason to hold a cellular attachment all day. Solar is useful on this box because the average load can be small. Panel size was not calculated.

**Starlink.** Use a Mini when it is the site's uplink. The specification sheet lists average consumption of 25–40 W. Left on all day, that is 600 Wh at the low end and 960 Wh at the high end. Those are multiplications of the sheet's average, not a measurement of a terminal outdoors. A small panel does not cover that load: a 100 W panel and four full-sun hours is about 400 Wh before charge losses. Solar for an always-on Mini is a real power system, not an accessory. Prefer a Mini that is already powered for other reasons. Service is a separate bill. On 2026-12-08 the Roam page showed the Mini kit at $99, with the words "typically $249", and Roam service starting at $55. Both numbers change.

The computer that runs the editor can sit on the same network as the gateway. It does not have to live in the field box. The field box is the radio, the modem or the terminal, and power.

## Software

The editor is local-first. It draws a polygon, edits corners, rejects a self-crossing ring, and exports a versioned file. The browser stores the last closed ring on that computer. Export is how the file leaves the browser. There is no login.

A boundary file has `kind` `virtual-fence-boundary`, a schema number, a short id, a version, a warning margin in meters, a closed ring of `{lat, lon}` corners, and `content_hash`. The hash is SHA-256 of a canonical JSON document of those fields, with keys sorted. A note is not part of the hash. Reordering keys does not change it. Moving a corner does.

Versions only increase. The collar activates a new file only after every corner is stored and the hash matches. Until then the old file remains the one in force.

The warning margin is a distance inside the ring, computed in the editor with an equirectangular approximation. It is fine for a paddock-scale preview. It is not a survey. GPS error has to fit inside that margin, and this design has no measured error for the UC6580.

Zones:

| Zone | Meaning |
| --- | --- |
| inside | Farther from the edge than the warning margin |
| warning | Inside, and within the warning margin |
| outside | Outside the ring |
| invalid | Bad ring, or a point that is not a coordinate |

Position files use `kind` `virtual-fence-track` and records with `app` `collar-position`. They are not boundary files. The sample square in `software/boundary/examples/boundary.example.json` is synthetic. It is not a site.

## Welfare and safety limits

The pulse is the last cue, not a control the operator presses. No screen in this design offers a button that shocks an animal. The editor can print "rules would allow a pulse". The default is that the output is off, and there is no output to turn on.

These limits follow public documents, not a lab test run for this design:

- The animal welfare committee [opinion on virtual fencing](https://www.gov.uk/government/publications/awc-opinion-on-the-welfare-implications-of-using-virtual-fencing-for-livestock/opinion-on-the-welfare-implications-of-using-virtual-fencing-systems-to-contain-move-and-monitor-livestock) says a system must not let a user deliver a shock on purpose, that manufacturers set a maximum strength, number, and duration which a user may lower and may not raise, that strength stays at the minimum that works, that a pulse is preceded by an auditory or vibration cue, and that an animal crossing back in is not given a cue or a shock on the way back.
- Wildlife Manual No. 140 ([PDF](https://www.npws.ie/sites/default/files/publications/pdf/IWM140.pdf)), describing a commercial collar in a cattle pilot: the audio scale lasts at least 5 seconds and at most 20 seconds and cannot skip ahead to the pulse; the collar in that pilot is given as 0.2 J and 3 kV; after three warning zones the cues stop, the animal is treated as outside, and cues return only once the animal is back inside.
- The [AWTG virtual fencing page](https://www.agriculture.gov.au/agriculture-land/animal/welfare/awtg/virtual-fencing) says the Animal Welfare Guide for Virtual Fencing was last revised in March 2026, and that the project was marked complete in June 2026. Read that guide before any animal trial. This design does not copy the guide's text.
- Nofence's 2025 user guide is a non-normative reference, not a specification for this project. The [boundary page](https://www.manula.com/manuals/nofence-as/master-user-guide/1/en/topic/the-nofence-boundary) says that if GPS accuracy is worse than 3.5 m, the collar emits no audio cue and no pulse. The [pulse page](https://www.manula.com/manuals/nofence-as/master-user-guide/1/en/topic/stromstotet) says a cattle pulse is up to 0.7 J, a sheep or goat pulse is up to 0.34 J, and collars are tested so the pulse reaches at least 1.5 kV. An older product sheet listed 0.2 J. These figures are literature bounds. They are not targets, and they were not measured here.
- The [literature review](https://www.agriculture.gov.au/sites/default/files/documents/Independent%20scientific%20literature%20review%20on%20animal%20welfare%20considerations%20for%20virtual%20fencing.pdf) describes the audio cue as the non-aversive signal and the pulse as the aversive one. Research tones in that review are not levels to copy onto a different speaker.

This repository does not specify pulse width, current, voltage, or a stimulus circuit. Any later hardware has to pass a welfare review, publish its own measured energy, and still obey the gate below. Until that review exists, the output stays disconnected.

The warning cue in this design is a fixed tone, or a short discrete pattern, from one mono piezo. A design target of about 95 dB is a target, not a measurement. Do not use a pitch that rises continuously with distance and then triggers a pulse at a set pitch. Do not use left and right speakers steered by a head-turn angle. Those choices are also patent design-around notes, below, and they are not legal advice.

The software gate, also implemented in `software/boundary` and covered by tests:

| Condition | Audio | Pulse |
| --- | --- | --- |
| GPS fix missing, or reported error worse than 3.5 m | off | off |
| Escape lockout active | off | off |
| No valid boundary stored | off | off |
| Heading back inside | off | off |
| Well inside | off | off |
| In the warning margin, other gates open | on | off |
| Outside, audio not finished | on | off |
| Outside, audio finished, output enabled, fewer than three pulses since the last return inside | on | on |
| Three pulses already used since that return | off | off |
| Pulse output disabled, which is the default | as the matching row | off |

A requested cap above three is clamped to three. A person may set a lower cap. A reported GPS error worse than 3.5 m blocks cues. A missing accuracy figure also blocks cues when the caller supplies the accuracy field. Three escape-and-return cycles inside 24 hours lock cues until a person re-arms that collar. A new boundary does not clear that lock. The same 24-hour rule is the default in OpenCollar's [welfare policy](https://github.com/open-pasture/opencollar/blob/main/docs/WELFARE-POLICY.md), which also says the thresholds still need welfare review. Audio, when it is used, runs at least 5 seconds and at most 20 seconds before a pulse can be considered. The editor does not time a real speaker. Its checkbox only previews the rule. The accuracy gate and the escape lock are in `software/boundary` and covered by tests.

Other rules for any later collar, still not a circuit:

- Fail quiet. Lost GPS, low battery, a missing boundary, a clock the collar does not trust, or a hardware fault disables the pulse. Tracking may continue. The animal can leave. That is the safe failure.
- If an individual keeps receiving pulses after herd-mates have learned the sound, take that animal off the virtual fence. The committee opinion notes that training pulses are not evenly spread across animals.
- Evidence cited above is mainly about cattle. Do not assume sheep, goats, or any other species are covered. Read the species-specific work first. This repository specifies no animal trial.
- Sound stays modest on the bench. Start at the lowest volume that is still clear at arm's length. A vibration motor is an optional extra cue. It is not part of the prototype.
- Mechanical harm is separate: rub, snag, weight, and a lithium cell in the weather. The field section states the enclosure and breakaway intent. A development board is not a collar.

## How this differs from OpenFence and OpenCollar

OpenFence (GPL-3.0) is a 2016 GPS fence: custom boards around a SAMD21, a GNSS module, and a HopeRF LoRa radio, plus a web app. Its [project log](https://hackaday.io/project/10725-openfence-digital-livestock-fencing) chooses a star network on purpose, because a mesh that keeps collar radios awake costs too much energy, and because animals move. The useful ideas to keep are behavioral: sound before a pulse, a versioned fence, and a collar that can run without a constant link. Reusing the code would pull this project under GPL-3.0, and reusing the board means a custom PCB. Do not start from OpenFence.

OpenCollar is the closer project for a field collar. See the field-collar section for the license split read on 2026-12-20. The public design at [openpasture.dev/collar](https://openpasture.dev/collar) puts the fence on the collar, uses sound first, holds GNSS at the top of the neck, and describes solar charging and a swappable lower bay. It states design targets and says those are targets rather than measurements except for one prototype fix. The page's status in September 2026 said a field test had not started. Do not copy OpenCollar sources into this tree. Stage 0–2 stays on the Heltec bench board and the local editor. Field v1 starts from OpenCollar and changes the radio plan to a star gateway.

## Patent and regulatory notes

These notes are design-around reminders. They are not legal advice, not a freedom-to-operate opinion, and not a claim that any product is clear of patents. Commercial sale needs a formal review by counsel. Google Patents status lines are assumptions by that site, not a legal conclusion. Checked on 2026-12-20.

- US 8,939,111, assigned to Nofence. Google Patents listed the status as Active and the anticipated expiration as 2030-12-22. The abstract describes increasing audio frequency in proportion to distance from the area, then one shock when the frequency reaches an upper limit. This design uses a fixed tone or a discrete pattern instead of a distance-scaled rising pitch.
- US 11,944,070, assigned to Halter. A Google Patents family table listed the status as Active and a date of 2039-04-22. Claim 1 describes two speakers, left and right, and an inertial sensor for head turn. This design uses one mono piezo.
- US 12,593,824, assigned to Vence. Claim 1 describes turning the location sensor off for a sleep time based at least in part on motion-sensor information. Review that patent before commercializing motion-gated GNSS duty cycling. An expiration date was not confirmed in this update.
- US 12,532,865, assigned to Agersens. Claim 1 describes expanding a boundary, watching a transition zone, then shrinking the boundary as animals move, when the fence itself is being moved. Review that method before building a guided fence-move feature. An expiration date was not confirmed in this update.
- Radio rules for the 902–928 MHz band include 47 CFR 15.247. A conducted limit of 1 W applies only together with the other conditions in that section, including bandwidth or hopping rules and antenna gain. A finished collar that is sold or marketed needs its own equipment authorization. A pre-certified module reduces some testing and does not remove host testing. This design is not an authorization.

## First prototype

No animal. No strap. No stimulus part. No high-voltage wire.

**Stage 0, this repository.** Run the editor. Draw a ring, export it, load the example, play the sample walk, and read the zone and the rule line. Confirm the pulse line stays off unless you deliberately open every gate, and that even then the page only prints a sentence.

**Stage 1, one board on a desk, still optional.** A Wireless Tracker V2 on USB-C. Outdoors, in a hand, confirm it can print a GNSS fix. Type that fix into the same zone function, or import it as a one-point track. Do not solder. Do not connect a sounder yet. The included headers can stay in the bag.

**Stage 2, two boards, still not worn.** A second board, either another tracker or a Wi-Fi LoRa gateway board, on the same channel settings. Carry one board in a hand and confirm the other hears a short test packet. That is a range walk, not a trial. Add a sounder only after the headers are soldered, and only on the bench, at low volume, driven by the zone "warning" or "outside". Leave every pulse pin unconnected. The firmware constant that would enable a pulse does not exist yet. Do not add it in this stage.

Stop there. A board in a weatherproof box, a strap, a weight budget, and any commercial pulse module are later work, and only after the welfare documents above have been read against the species and the local law. They are not a checklist in this repository.

## Open questions

- Which country's radio rules, and which antenna band, the first radios will use.
- Whether the carrier at a site offers LTE-M or NB-IoT, or only a Cat-1 modem.
- How large a ring should be before it is split across LoRa packets, and the exact bytes of that frame.
- How the gateway should number position reports so two gateways can drop duplicates.
- What GPS error the UC6580 actually gives under open sky and under trees, and therefore how wide the warning margin must be.
- What the tracker draws while asleep, on the board, not on the chip datasheet.
- Whether a season-long collar should switch to the OpenCollar hardware instead of an ESP32 board.
- Which commercial containment module, if any, has a datasheet at or below the 0.2 J example, and a measurement that matches the datasheet.
- Whether cattle are the only species in scope.
- How polygon holes, water, and more than one pasture should be drawn. The editor is one ring.
- How a collar learns the time. A boundary file does not require a clock. Cue timing does.
- What a wearable may weigh, and how it comes off if it snags. Not designed, because the prototype is not worn.

## What was not verified

- No radio range, no packet loss, and no current was measured.
- The LoRa duration is calculated. The Semtech PDF was not re-downloaded on 2026-12-08.
- The Heltec V3 price is cited from Meshfield, which attributes it to the Heltec store on 2026-11-27. The Heltec page itself was not opened for that board on 2026-12-08.
- The T-Beam Supreme GNSS description is from Meshfield. The store page confirmed $37.12 and a sold-out flag, and the excerpt did not include a full specification table.
- The T-A7670 and T-Beam Supreme pages were sold out. Stock was not checked by placing an order.
- Starlink's 600–960 Wh/day figures are 25 W and 40 W times 24 hours. A terminal outdoors was not measured. The kit price is what the Roam page showed on 2026-12-08.
- No LTE-M board price was opened.
- Battery, sounder, enclosure, and strap prices were not opened.
- The 0.2 J and 3 kV figures are quoted from the wildlife manual's description of a commercial collar. They were not measured here.
- OpenCollar's field status is what its site said. This design did not reproduce their fix.
- Map tiles and the Leaflet script load from public hosts when you open the editor. The unit tests do not need them.
- The equirectangular margin is an approximation.
