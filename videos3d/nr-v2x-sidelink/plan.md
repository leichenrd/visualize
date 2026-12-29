# NR V2X Sidelink (Unicast / Groupcast) — 3D Storyboard

## Overview
- **Topic:** NR V2X Sidelink (Unicast / Groupcast) — Direct vehicle-to-vehicle cooperative driving with HARQ feedback & sensor sharing
- **Tier:** L (Large — 5 acts, camera choreography, instanced particles, orthographic HUD, bloom pass)
- **Architecture:** Single deterministic WebGL Three.js scene (`window.__renderAt(t)` pure function of time `t`, fixed-seed `mulberry32(0x5EED2026)`)
- **One-sentence arc:** When a tall non-V2X truck hides a stalled hazard from Ego vehicle `V2`, Lead vehicle `V1` perceives it with LiDAR, shares it over **PC5 Groupcast** with **HARQ `ACK`/`NACK` + retransmission** to overcome RF shadowing, and `V2` negotiates a **PC5 Unicast** merge with `V4` for a synchronized cooperative lane change.
- **Format:** `1280 × 720 @ 30 fps`, **16.0 s** (480 frames)

## Palette & Lighting Rig
- **Background & Fog:** Midnight slate `#070b14` (`FogExp2(0x070b14, 0.017)`)
- **Road Surface:** Charcoal asphalt `#131926`, crisp slate lane markings, brushed metallic guardrails
- **Vehicles:**
  - `V1` (Lead/TX, Left Lane): Pearl silver `#dce6f5`, cyan accent, spinning roof LiDAR puck
  - `V2` (Ego, Center → Right Lane): Metallic slate blue `#5f86b8`, cyan accent, right amber turn signal
  - `V3` (Groupcast peer, Right Lane): Metallic slate blue `#5f86b8`
  - `V4` (Groupcast/Unicast peer, Right Lane): Metallic slate blue `#5f86b8`
  - Cargo Truck (Occluder, non-V2X): Matte dark slate `#2a3342`
  - Stalled Hazard (Center Lane ahead): Dark matte chassis `#1f2430` with pulsing crimson/amber flashers
- **Color Semantics:**
  - **Cyan `#00e5ff`:** LiDAR sweep, point cloud perception, **PC5 Unicast** (1-to-1) link
  - **Amber Gold `#ffb020`:** **PC5 Groupcast** (1-to-M) range dome & `PSSCH` perception packets
  - **Emerald `#22e58b`:** **HARQ `ACK` (`PSFCH`)**, merge pocket, & confirmed cooperative trajectory
  - **Crimson `#ff3b5c`:** Stalled hazard, blocked line-of-sight, RF shadowing, & **HARQ `NACK` (`PSFCH`)**
- **Lighting:** `RoomEnvironment` PMREM reflections (`environmentIntensity = 0.60`) + `HemisphereLight(0x7aa8f5, 0x080d18, 0.52)` + key `DirectionalLight(0xf2f7ff, 2.15)` + cyan rim `DirectionalLight(0x00d9ff, 1.55)` + pulsing crimson `PointLight` at hazard. Rendered with crisp ACESFilmic WebGL + additive optical glow layers (no full-screen bloom, preventing clearcoat specular blowout and keeping all 3D pills & orthographic HUD razor-sharp).

## 5-Act Breakdown (`0.0s – 16.0s`)

1. **Act 1 (`0.0s – 3.0s`) — Direct PC5 Scene & Blind Spot**
   - Camera: `[4.8, 4.4, 14.5] → [2.2, 4.8, 11.8]`, lookAt `[-0.4, 0.9, -6.5]`
   - Beats: Highway scrolling at `18 m/s`. Distant dimmed `gNB` silhouette with bypassed PC5 label. `V2`'s forward radar cone terminates at the tall non-V2X cargo truck with a crimson `BLOCKED LOS` barrier bar, hiding the stalled hazard beyond.

2. **Act 2 (`3.0s – 6.2s`) — Cooperative Sensor Sharing (CPM)**
   - Camera: `[-7.8, 5.8, -3.2]`, lookAt `[-0.8, 0.8, -14.5]`
   - Beats: `V1`'s roof LiDAR emits a sweeping volumetric cyan fan across the stalled hazard. ~280 instanced glowing points (`InstancedMesh`) materialize on the hazard chassis, lock into a wireframe `EdgesGeometry` bounding box, and compress into an amber `CPM` packet rising to `V1`'s V2X antenna.

3. **Act 3 (`6.2s – 10.5s`) — PC5 Groupcast & HARQ Feedback (`PSSCH` → `PSFCH` → Retx)**
   - Camera: `[-9.2, 12.2, 9.2]`, lookAt `[0.2, 0.5, -1.8]`
   - Beats:
     - `6.2–7.4s`: Amber Groupcast range ring expands from `V1`; 3 arched `PSSCH` capsules fly along `QuadraticBezierCurve3` arcs to `{V2, V3, V4}`.
     - `7.3–8.2s`: `V2` & `V4` flash emerald decode rings. RF shadowing burst near the cargo truck disrupts `V1 → V3` (crimson `CRC FAIL`).
     - `8.2–9.3s`: `PSFCH` feedback slot — emerald `ACK` pulses fly `V2→V1` and `V4→V1`; crimson `NACK` pulse returns `V3→V1`.
     - `9.3–10.5s`: Targeted **HARQ Retx (`RV1`)** arc flies `V1→V3`; `V3` combines cleanly and sends emerald `ACK`. Cyan X-ray wireframe hazard ghost + perception rays link `V2, V3, V4` through the truck.

4. **Act 4 (`10.5s – 13.5s`) — PC5 Unicast Negotiation (1-to-1 Merge)**
   - Camera: `[9.8, 5.4, 11.2]`, lookAt `[1.7, 0.7, 4.6]`
   - Beats: Groupcast ring fades. Dedicated electric-cyan dual-rail **PC5 Unicast** link locks strictly between `V2 ↔ V4`. `V2` sends `MCM MERGE REQ` (`10.8–11.8s`) → `V4` replies emerald `PSFCH ACK + YIELD` (`11.8–12.7s`) → `V4` decelerates (`z: 7.6 → 10.8`) opening an emerald **Merge Gap** behind `V3`.

5. **Act 5 (`13.5s – 16.0s`) — Synchronized Cooperative Driving Payoff**
   - Camera: `[8.5, 8.8, 15.0] → [-4.2, 10.8, 15.2]`, lookAt `[0.5, 0.6, -2.5]`
   - Beats: Glowing emerald S-curve spline traces into the opened Right Lane pocket. `V2` blinks its right amber turn signal and executes a smooth yaw-aligned cooperative merge, bypassing the truck and stalled hazard while active links pulse through `t = 16.0s`.

## Deterministic Scene Contract
- `window.__meta = {fps: 30, duration: 16, width: 1280, height: 720}`
- `window.__renderAt = t => { ... }` (zero `requestAnimationFrame`, `Clock`, `Date.now()`, or unseeded `Math.random()`)
- All `CanvasTexture` HUD & 3D pill textures are pre-baked synchronously before `window.__renderAt(0)`.
