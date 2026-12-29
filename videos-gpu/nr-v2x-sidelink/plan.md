# NR V2X Sidelink (PC5 Unicast / Groupcast) — Shader Storyboard

- **Title:** NR V2X Sidelink: Cooperative Driving with HARQ Feedback & Sensor Sharing
- **Tier:** M (Moderate) — flat-cost 2D SDFs + procedural RF beams, wavefront arcs, LiDAR perception wedge, and OFDM resource pool strip
- **Duration / Loop:** 10.0s seamless loop (`600` frames at `60` fps, `1920x1080`)
- **Backend:** Rust `wgpu = 30.0.1` headless fullscreen WGSL shader (only `scene.wgsl` is authored)

## One-Sentence Arc
Across a three-lane night highway, a lead autonomous vehicle detects a stalled road hazard via LiDAR, shares a Collective Perception Message (CPM), establishes a PC5 Unicast link with HARQ NACK/retransmission/ACK recovery, coordinates a Zone-ID Groupcast maneuver with multi-UE HARQ-ACK consensus so the platoon yields and changes lanes cleanly, then cruises smoothly back to loop seamlessly at `t = 10.0s`.

## Visual Mechanisms
1. **Top 4-Act Progress Indicator:** Four rounded pill bars tracking Acts 1–4 in each act's signature color.
2. **3-Lane Highway & Radar Frame:** Aspect-corrected dark-asphalt band, crisp double shoulder rails, integer-period scrolling dashed lane dividers (`v = 0.60`, period `0.20` -> exact 30 cycles in 10.0s), and faint ego-centered V2X range rings (`r = 0.22, 0.44, 0.66`).
3. **Vehicle & Hazard SDFs:** Rounded-box chassis SDFs with tinted canopy insets, role-colored rims, headlight cones, rear brake/tail bars, roof V2X antenna beacons, heading rotation during lane changes, and a stalled crimson hazard vehicle with 4-corner amber blinkers and detection reticle.
4. **Act 1 (`0.3s – 3.0s`) — Collective Perception / Sensor Sharing (CPM):** Sweeping teal-mint forward LiDAR wedge, hazard detection lock box, expanding CPM broadcast wave, and translucent "see-through awareness" vectors from occluded followers to the hazard.
5. **Act 2 (`2.4s – 5.4s`) — PC5 Unicast + HARQ Recovery:** Directed electric-cyan Unicast beam (`V0 -> V1`), mid-channel amber fade/interference ripple, coral-amber PSFCH HARQ-NACK return arc (`V1 -> V0`), boosted white-cyan double-packet HARQ redundancy retransmission, and luminous emerald PSFCH HARQ-ACK return arc (`V1 -> V0`).
6. **Act 3 (`5.1s – 8.2s`) — PC5 Groupcast + Cooperative Lane Change:** Violet-magenta Zone-ID segmented coverage boundary encompassing `V1–V4`, expanding segmented Groupcast wavefront arcs, 4-way fan-out packets, synchronized emerald multi-UE PSFCH HARQ-ACK convergence with consensus halo, and luminous cyan-teal S-curve trajectory ribbons guiding `V0`/`V1` through the opened merge gap.
7. **Act 4 (`8.2s – 10.0s`) — Harmonized Cooperative Cruise:** Smooth return to baseline lanes and calm periodic cyan/emerald keep-alive pulses returning cleanly to `t = 0.0s`.
8. **Bottom NR Sidelink OFDM Resource Pool Strip:** 24-slot × 4-subchannel dark-glass grid (`PSCCH`, 2× `PSSCH`, `PSFCH`) with time-synchronized colored resource blocks and a sweeping glowing playhead.
9. **Tone Mapping & Safe Vignette:** Soft filmic tone map (`1.0 - exp(-col * 1.15)`) and safe `1.0 - smoothstep(low, high, d)` vignette.

## Palette Story
- **Canvas & Highway:** Obsidian-navy (`#04070F`) with dark slate asphalt (`#080E18`)
- **Act 1 (CPM Sensor Sharing):** Teal-mint (`#14F1C9`)
- **Act 2 (PC5 Unicast & HARQ):** Electric cyan (`#00D8FF`) → coral-amber NACK (`#FF5E3A`) → white-cyan retx → luminous emerald ACK (`#22FF88`)
- **Act 3 (PC5 Groupcast & Maneuver):** Vivid violet-magenta (`#C84BFF` / `#FF3EA5`) → emerald multi-UE ACK consensus (`#22FF88`) & cyan-teal trajectory ribbons
- **Act 4 (Cruise):** Calm teal-cyan and emerald keep-alive pulses
