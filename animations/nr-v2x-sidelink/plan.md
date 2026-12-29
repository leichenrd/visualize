# NR V2X Sidelink (Unicast / Groupcast): Direct V2V Cooperative Driving with HARQ Feedback & Sensor Sharing

## Overview
- Topic: 5G NR V2X Sidelink (PC5) Unicast & Groupcast — Direct V2V Cooperative Driving with HARQ Feedback & Sensor Sharing
- Tier: T2 Moderate (5 acts, single chaptered `Scene`)
- Architecture: Single `Scene` class (`NRV2XSidelink`) with 5 `self.next_section(...)` chapter markers
- Hook: An ego vehicle (`V1`) approaches an occluded road hazard hidden behind a freight truck while a lead vehicle (`V0`) sees it — direct PC5 V2V outperforms tower-relayed cellular Uu.
- Problem statement: Enable ultra-reliable, low-latency cooperative driving without relying on cellular base stations via (1) Collective Perception (CPM) sensor sharing, (2) Unicast & Groupcast PC5 links, and (3) 2-stage SCI + PSFCH HARQ feedback targeting `>99.99%` reliability.
- Narrative arc: Hook with occlusion and Uu-vs-PC5 latency -> show see-through sensor sharing via CPM -> compare Unicast (1-to-1) vs. Groupcast (1-to-Many) with HARQ options -> zoom into the slot/subchannel resource grid for 2-stage SCI, PSFCH ACK/NACK, and RV1 soft combining -> finish with a synchronized cooperative highway maneuver and 3-pillar summary.
- Estimated length: ~118 seconds (1m 58s)
- Palette: Classic — bg `#1C1C1C`, primary `#58C4DD` (BLUE), secondary `#83C167` (GREEN), accent `#FFFF00` (YELLOW), alert `#FC6255` (RED), neutrals `WHITE`/`GREY_A..D`/`#2B2D32` road/`#25272C` panel
- Layout zones (14.22 × 8.0 canvas, safe box X ∈ [-6.5, 6.5], Y ∈ [-3.58, 3.58]):
  - Top header band: `y = 3.35`, horizontal divider at `y = 2.95`
  - Content stage: `y ∈ [-2.70, 2.75]`, `x ∈ [-6.45, 6.45]`
  - Bottom caption band: `y = -3.32` (max width `12.6`, `font_size=21`)
- Typography note: LaTeX is unavailable on this machine; all text uses `Text()` + geometric primitives (no `MathTex`/`Tex`).

## Act 1: Hook & Direct PC5 Sidelink   [section: Act 1 - Direct PC5 Sidelink]
Purpose: Frame the user's requested topic, contrast cellular Uu vs. direct PC5 sidelink on a real occlusion scenario, and state the formal problem/goals.
Beats:
1. Title card: `"NR V2X Sidelink (Unicast / Groupcast)"` + subtitle + yellow underline [technique: Write, GrowFromCenter, FadeIn, ~3.2s]
2. Highway occlusion setup: 2-lane road, `V1`, `Truck`, `Hazard`, `V0` [technique: FadeIn, Create, ~3.0s]
3. Cellular Uu indirect path (`V0 -> gNB -> V1`, `30-100 ms`, red dashed) vs. Direct PC5 (`V0 -> V1`, `< 10 ms`, blue curved arrow + RF waves) [technique: Create, Indicate, Broadcast/Arcs, ~7.0s]
4. Formal Problem Statement Card (3 numbered engineering goals) [technique: FadeIn, LaggedStart, ~5.5s]
Transition out: FadeOut all mobjects (~0.6s).

## Act 2: Direct Sensor Sharing (CPM)   [section: Act 2 - Sensor Sharing CPM]
Purpose: Show how Collective Perception Messages (CPM) eliminate blind spots through see-through sensor fusion.
Beats:
1. Road + vehicles (`V1`, `Truck`, `Hazard`, `V0`) [technique: FadeIn, ~2.0s]
2. `V1` occluded sensor cone clipped at truck rear + red `"Occluded Blind Spot"` zone [technique: Create, DrawBorderThenFill, ~3.5s]
3. `V0` clear green sensor cone sweeping onto `Hazard` + `Indicate(hazard)` [technique: Create, Indicate, ~3.0s]
4. CPM payload bar + `"CPM"` packet traveling along PC5 arc from `V0` to `V1` with RF waves [technique: MoveAlongPath, FadeIn, ~5.5s]
5. See-through fusion payoff: pulse `V1`, fade blind spot, dashed green sightline through truck + detection box around `Hazard` [technique: FadeOut, Create, Indicate, ~5.0s]
Transition out: FadeOut all mobjects (~0.6s).

## Act 3: Unicast vs. Groupcast Cast Modes   [section: Act 3 - Unicast vs Groupcast]
Purpose: Contrast 1-to-1 PC5-RRC Unicast negotiation with 1-to-Many Groupcast dissemination and its two HARQ feedback options.
Beats:
1. Two side-by-side framed panels enter (`UNICAST (1-to-1)` left, `GROUPCAST (1-to-Many)` right) [technique: Create, Write, ~2.2s]
2. Left panel: mini 2-lane road, `V1 -> V2` `"1. Merge Req"`, `V2 -> V1` `"2. Gap OK + ACK"`, `V2` opens gap and `V1` merges smoothly along `CubicBezier` [technique: Create, MoveAlongPath, ~7.0s]
3. Left panel summary bullets (L2 ID pair, ACK/NACK HARQ, lane negotiation) [technique: LaggedStart, ~2.2s]
4. Right panel: mini 1-lane platoon (`V3`, `V2`, `V1`, `V0`), `R_min` bracket excluding `V3`, broadcast wave `"Brake / CPM"` from `V0` [technique: Create, ShowPassingFlash/FadeIn, ~5.0s]
5. Right panel Groupcast HARQ options: highlight Opt 1 (`NACK-only`, `V2` red NACK, `V3` silent) then Opt 2 (`ACK/NACK`, `V1` green ACK + `V2` red NACK) [technique: Indicate, Circumscribe, ~6.5s]
Transition out: FadeOut all mobjects (~0.6s).

## Act 4: Inside PC5 — 2-Stage SCI & PSFCH HARQ   [section: Act 4 - Sidelink Channels and HARQ]
Purpose: Visualize the actual NR V2X Mode 2 slot/subchannel resource grid carrying PSCCH/PSSCH, 2-stage SCI, PSFCH feedback, and soft-combined retransmission.
Beats:
1. Draw 5×3 time-frequency resource grid (`Slot t`..`t+4`, `Subch 0`..`2`) + right protocol status panel frame [technique: Create, FadeIn, ~3.0s]
2. Step 1 (`Slot t`): fill `PSCCH / SCI-1` (yellow corner) + `PSSCH / SCI-2 + Data` (blue main block) + light Step 1 status card [technique: GrowFromEdge, FadeIn, ~5.0s]
3. Step 2 (Decoding): show `V1: CRC OK` (green) and `V2: Interference -> CRC FAIL` (red flash on Slot `t`) [technique: Indicate, FadeIn, ~4.0s]
4. Step 3 (`Slot t+2` PSFCH): curved arrow from Slot `t` to trailing PSFCH strip of `Slot t+2`, light green `ACK` (V1) and red `NACK` (V2) + Step 2 status card [technique: Create, Indicate, ~6.0s]
5. Step 4 (`Slot t+4` Retx): curved arrow from `NACK` to `Slot t+4`, fill `SCI-1` + `PSSCH Retx (RV1)` with green glow + final green `ACK` + Step 3 card showing `Soft Combine -> CRC OK` and `>99.99% reliability` [technique: Create, Indicate, Circumscribe, ~7.5s]
Transition out: FadeOut all mobjects (~0.6s).

## Act 5: Cooperative Driving Payoff & Recap   [section: Act 5 - Payoff and Recap]
Purpose: Show the complete multi-vehicle cooperative maneuver enabled by Acts 2–4, then compress the story into 3 memorable pillar cards.
Beats:
1. Highway scene with `Hazard`, `Truck`, `V0`, `V1`, `V2`, `V3` + Groupcast wave from `V0` with green `ACK` marks on `V1, V2, V3` [technique: FadeIn, Create, ~4.0s]
2. Brief Unicast link `V1 <-> V2`, smooth synchronized lane-change & spacing maneuver along dashed green trajectories, `"Zero-Collision Cooperative Maneuver Achieved"` banner [technique: MoveAlongPath, FadeIn, ~6.0s]
3. Fade highway; display 3-pillar summary cards (`1. Direct PC5`, `2. Cast Modes`, `3. PSFCH HARQ`) + closing caption [technique: LaggedStart, FadeIn, ~6.0s]
Transition out: Final FadeOut all mobjects (~0.8s).

## Shared Elements
- Color semantics remain consistent throughout all 5 acts: `PRIMARY` (`#58C4DD`) = PC5/data/ego, `SECONDARY` (`#83C167`) = success/ACK/clear vision/fused track, `ACCENT` (`#FFFF00`) = SCI-1/control/focus/R_min, `ALERT` (`#FC6255`) = hazard/blind spot/Uu delay/NACK/CRC fail.
- Top header band (`ACT N` pill + title + divider) and bottom caption band persist in exact coordinates across Acts 1–5.
