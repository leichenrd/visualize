# The Riemann Hypothesis: Prime Numbers, the Zeta Function, and the Critical Line

## Overview
- Topic: The Riemann Hypothesis — prime counting, analytic continuation of `ζ(s)`, the critical line `Re(s) = 1/2`, and Riemann's explicit formula ("music of the primes").
- Tier: T2 Moderate (5 acts, single chaptered `Scene`)
- Architecture: Single `Scene` class (`RiemannHypothesis`) with 5 `self.next_section(...)` chapter markers
- Hook: The jagged prime-counting staircase `π(x)` tracks the smooth integral `Li(x)` closely — what governs the seemingly random error `π(x) - Li(x)`?
- Problem statement: Define `ζ(s)` and Euler's product connecting it to all primes, then state the Riemann Hypothesis (1859): every non-trivial zero of the analytic continuation of `ζ(s)` lies on the critical line `Re(s) = 1/2`.
- Narrative arc: Hook with `π(x)` vs `Li(x)` and formal statement -> map `ζ(s)` onto the complex `s`-plane -> animate `ζ(1/2 + i·t)` spiraling directly through `0` at the first four zero heights (contrasted with `Re(s) = 0.75` missing `0`) -> reconstruct the Chebyshev prime staircase `ψ(x)` using 0, 3, 10, and 30 zeta-zero harmonics (and show how an off-line zero breaks the fit) -> close with current status (`10^13` zeros verified, `$1M` Millennium Prize) and a 3-pillar summary.
- Estimated length: ~105 seconds (1m 45s)
- Palette: Classic — bg `#1C1C1C`, primary `#58C4DD` (BLUE), secondary `#83C167` (GREEN), accent `#FFFF00` (YELLOW), alert `#FC6255` (RED), neutrals `WHITE`/`GREY_A..D`/`#25272C` panel/`#1F2126` subpanel/`#40444E` divider
- Audio: Post-mux workspace default `backgroundmusic.mp3` via `ffmpeg` (loudnorm `-18 LUFS`, `1.5 s` fade-in, `3.0 s` fade-out, stereo AAC `192 kbps`).
- Layout zones (14.22 × 8.0 canvas, safe box X ∈ [-6.45, 6.45], Y ∈ [-3.58, 3.58]):
  - Top header band: `y = 3.36`, divider at `y = 2.95`
  - Content stage: `x ∈ [-6.40, 6.40]`, `y ∈ [-2.70, 2.75]`
  - Bottom caption band: `y = -3.32` (`font_size=21`, max width `12.6`)
- Typography note: LaTeX is unavailable on this machine; all text, tick labels, formulas, and live readouts use `Text()` + geometric primitives (no `MathTex`/`Tex`/`DecimalNumber`).

## Act 1: Primes & Formal Statement   [section: Act 1 - Primes and Statement]
Purpose: Pose the prime-counting mystery visually and state the Riemann Hypothesis formally before diving into the complex plane.
Beats:
1. Title card (`"The Riemann Hypothesis"` + accent bar + subtitle) [technique: Write, GrowFromCenter, FadeIn, ~3.4s]
2. Clean plot of exact prime staircase `π(x)` vs smooth `Li(x)` on `x ∈ [0, 50]` with legend pills and red gap highlight at `x = 43` [technique: Create, FadeIn, Indicate, ~7.0s]
3. Formal Statement Card: `ζ(s)` Dirichlet series, Euler product over primes, and the 1859 Hypothesis (`Re(s) = 1/2`) [technique: FadeIn, LaggedStart, ~6.0s]
Transition out: FadeOut all mobjects (~0.55s).

## Act 2: Mapping ζ(s) onto the Complex Plane   [section: Act 2 - Complex s-Plane]
Purpose: Demystify analytic continuation, the pole at `s = 1`, trivial zeros, the critical strip, and the critical line.
Beats:
1. Draw complex `s`-plane (`Re(s) ∈ [-6.5, 3.5]`, `Im(s) ∈ [-5, 25]`) + 4 stacked legend cards dimmed [technique: Create, FadeIn, ~2.8s]
2. Highlight `Re(s) > 1` convergent half-plane, `ζ(2) = π²/6 ≈ 1.645`, and red pole `X` at `s = 1` [technique: FadeIn, GrowFromCenter, ~4.0s]
3. Sweep analytic continuation band leftward across `Re(s) ≤ 1` [technique: GrowFromEdge, ~3.0s]
4. Plot trivial zeros at `s = -2, -4, -6` [technique: LaggedStart, ~2.8s]
5. Shade critical strip `0 < Re(s) < 1`, draw golden critical line `Re(s) = 1/2`, and illuminate first two non-trivial zeros `1/2 + 14.13i` and `1/2 + 21.02i` [technique: Create, Flash, Circumscribe, ~5.5s]
Transition out: FadeOut all mobjects (~0.55s).

## Act 3: Spiraling Through Zero on the Critical Line   [section: Act 3 - Spiraling Through Zero]
Purpose: Give real visual intuition using exact Borwein numerical evaluation of `ζ(s)`.
Beats:
1. Side-by-side panels: Input `s`-plane (critical strip zoom, left) and Output `w = ζ(s)` plane (right) with green target ring at `0` [technique: Create, FadeIn, ~2.8s]
2. Animate `t` from `0` to `14.1347`: moving dot walks up `Re(s) = 1/2` while `ζ(1/2 + i·t)` spirals right through `0`; flash origin and lock green dot `14.13i` [technique: ValueTracker, always_redraw, Create, Flash, ~6.0s]
3. Continue `t` through `21.02i`, `25.01i`, `30.42i` to `32.0`, locking each zero on the critical line [technique: Create, Flash, FadeIn, ~7.8s]
4. Dim blue curve; trace exact off-line curve `Re(s) = 0.75` (`t ∈ [2.5, 31.5]`) in red, visibly missing `0`, with alert pill `"Re(s) = 0.75 misses 0!"` [technique: Create, FadeIn, Circumscribe, ~5.5s]
Transition out: FadeOut all mobjects (~0.55s).

## Act 4: The Music of the Primes (Explicit Formula)   [section: Act 4 - Music of the Primes]
Purpose: Show why zeta zeros encode prime locations and why `Re(ρ) = 1/2` controls the error term.
Beats:
1. Clean plot of Chebyshev prime-power staircase `ψ(x)` (`x ∈ [2, 32]`) + dashed baseline `y = x` + right-side formula & amplitude cards [technique: Create, FadeIn, ~3.2s]
2. Morph smooth curve `y = x` -> `3` zeros -> `10` zeros -> `30` zeros (`SECONDARY`, locking onto prime jumps) with updating counter pill [technique: Transform, ReplacementTransform, ~8.5s]
3. Overlay hypothetical shifted first zero (`Re(ρ₁) = 0.90`) in red showing wild error oscillation away from `ψ(x)`, then fade it out and highlight the `O(√x · ln x)` guarantee [technique: Create, FadeOut, Circumscribe, ~6.0s]
Transition out: FadeOut all mobjects (~0.55s).

## Act 5: Status Today & Key Takeaways   [section: Act 5 - Status and Summary]
Purpose: Anchor the video in mathematical history and synthesize the three core ideas cleanly.
Beats:
1. Top status pills (`10^13` zeros verified on `Re(s) = 1/2`; unproven since `1859` / `$1,000,000` Millennium Prize) [technique: FadeIn, ~2.2s]
2. Three evenly spaced recap cards (`1. Zeta & Primes`, `2. Critical Line`, `3. Prime Harmony`) + closing caption [technique: LaggedStart, ~5.0s]
Transition out: Final FadeOut all mobjects (~0.8s).

## Shared Elements
- Consistent color semantics across all 5 acts: `PRIMARY` (`#58C4DD`) = primes / convergent `ζ` / critical-line spiral / harmonic sum; `SECONDARY` (`#83C167`) = zeros on `Re(s) = 1/2` / `N=30` fit / verified result; `ACCENT` (`#FFFF00`) = critical line / `Li(x)` / focus; `ALERT` (`#FC6255`) = error gap / pole `s = 1` / off-line curve missing `0` / wild oscillation.
- Header band (`ACT N` pill + title + divider) and bottom caption band stay locked across Acts 1–5.
