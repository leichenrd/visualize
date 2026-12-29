# NR V2X Sidelink (Unicast / Groupcast) — Remotion Storyboard

- **Title**: NR V2X Sidelink (Unicast / Groupcast)
- **Subtitle**: Direct vehicle-to-vehicle cooperative driving with HARQ feedback & sensor sharing
- **Tier**: M (Moderate) — 1 composition, 5 sequential scenes, reusable HUD/vehicle/RF components, 28 s (<= 30 s)
- **Pinned Scaffold**: `create-video@4.0.534` (template dependencies: `remotion@4.0.551`, `@remotion/cli@4.0.551`, `react@19.3.1`)
- **Build Strategy**: Local NTFS scratch build (avoids Google Drive File Stream 0-byte writes and `node_modules/` sync); clean project (`plan.md`, `package.json`, `src/`, `out/`, `final.mp4`) synced back to `videos-react/nr-v2x-sidelink/`.

## Composition Registry

| ID | Resolution | FPS | Duration | Frames |
| :--- | :--- | :--- | :--- | :--- |
| `NRV2XSidelink` | `1920x1080` | `30` | `28.0 s` | `840` |

## Visual System

- Palette: Dark engineering slate (`#080D16` background, `#111A2B` road surface, frosted glass `#0F172A` cards)
- Semantic signal colors:
  - Cyan (`#38BDF8`): Ego `V1`, PC5 control / PSCCH `SCI 1-A`
  - Indigo (`#818CF8`): Unicast link, PSSCH `SCI 2-A + TB`
  - Teal (`#2DD4BF`): Groupcast CPM, LiDAR FoV, Cooperative path
  - Mint Green (`#34D399`): HARQ ACK, CRC Pass, Synced
  - Coral (`#FB7185`): HARQ NACK, Shadowing Loss, Hazard Alert
  - Amber (`#F59E0B`): HARQ Retransmission (`RV1`), Caution
- Fonts: `'Segoe UI', 'Helvetica Neue', Arial, sans-serif` (UI/titles) & `'Consolas', 'Cascadia Mono', monospace` (RF labels/telemetry)
- Easing: `Easing.bezier(0.16, 1, 0.3, 1)` + damped `spring()` — strictly frame-pure, no CSS transitions/animations, no `Math.random()`.

## Sequence Breakdown & Primitives

| Scene | Frame Range | Duration | Visual Beat & Primitives |
| :--- | :--- | :--- | :--- |
| **S1: PC5 Sidelink Intro** | `0–134` | `4.5 s` | Kinetic `interpolate` title slide + faded gNB tower (`BYPASSES CELL TOWER`) vs. live 2-lane highway strip with `V1 ↔ V2` direct PC5 beam + 3 `spring` feature pills (`Direct PC5 Link`, `Unicast & Groupcast`, `PSFCH HARQ`). |
| **S2: Unicast 1-to-1 + Slot Grid** | `135–314` | `6.0 s` | Upper stage: 3-lane highway (`V1` → `V2`) PC5-RRC lock, quadratic Bézier `PacketPill` for `SCI 1-A + MCM`, return `PSFCH ACK`. Lower stage: 14-symbol × 3-subchannel `SidelinkSlotGrid` with synchronized vertical playhead sweeping `AGC → PSCCH → PSSCH → GAP → PSFCH → GAP`. |
| **S3: Groupcast Sensor Sharing** | `315–494` | `6.0 s` | Full 3-lane highway with semi-truck occluder + stalled hazard ahead. `V1` sweeps rotating emerald LiDAR wedge, broadcasts Groupcast `CPM` inside dashed `R_min = 120m` ring. `V2` & `V4` receive (`CPM RX ✓` + dashed see-through sightlines); `V3` hits truck RF shadow (`SHADOWING • CRC FAIL ✕`). |
| **S4: PSFCH HARQ Recovery** | `495–689` | `6.5 s` | Upper stage: Platoon RF recovery — `V2`/`V4` pulse `ACK`, `V3` fires coral `NACK`, `V1` sends amber `Re-Tx (RV1)`, `V3` soft-combines (`IR Combine 100%` → `CRC PASS ✓`) and replies `ACK`. Lower stage: side-by-side Option 1 (`NACK-Only, Distance R_min`) vs. Option 2 (`Per-Member ACK/NACK`) comparison with animated reliability meter (`91.2% → 99.99%`). |
| **S5: Cooperative Maneuver** | `690–839` | `5.0 s` | Glowing emerald coordinated maneuver trajectory bends around truck & hazard. `V1–V4` smoothly follow parametric `(x, y, yawDeg)` paths past obstacle. Top translucent Summary KPI strip springs in clear of the lanes with 3 takeaway cards. |

## Caption Script

1. **S1**: "Direct V2V over 3GPP PC5 Sidelink bypasses the cell tower for sub-5 ms cooperative driving."
2. **S2**: "Unicast links pair two vehicles with PSCCH/PSSCH data and dedicated PSFCH HARQ-ACK feedback."
3. **S3**: "Groupcast shares lead-vehicle LiDAR detections across the platoon—extending sight through blind spots."
4. **S4**: "When shadowing drops a packet, PSFCH NACK triggers an instant HARQ retransmission for 99.99% reliability."
5. **S5**: "NR V2X Sidelink turns isolated sensors into a synchronized, fault-tolerant cooperative driving network."

## Audio Assets

- Visual-first silent explainer (no external voiceover or music files required).
