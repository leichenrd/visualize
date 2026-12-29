# Visualize

Cross-platform workspace for interactive HTML explainers (`/visualize`) and code-driven video animations (`/manim`, `/wgpu-shaders`, `/remotion`, `/threejs`).

- **GitHub (source, plans, configs, narration `voice.json`, shared music):** this repository
- **Google Drive (finished `.mp4` renders):** `My Drive/AGY/Visualize-outputs/` (gitignored; machine-specific path stored in `.env.local`)

---

## Project Index

| Category | Topic | Engine / Skill | Key Source | Output |
| :--- | :--- | :--- | :--- | :--- |
| Interactive HTML | `el-nino` | `/visualize` (Engine A) | `el-nino/scene.mjs`, `model.mjs`, `build.mjs` | `el-nino/dist/el-nino.html` |
| Interactive HTML | `skyscraper` | `/visualize` (Engine A) | `skyscraper/scene.mjs`, `model.mjs`, `build.mjs` | `skyscraper/dist/skyscraper.html` |
| Interactive HTML | `nuclear-fusion` | `/visualize` (Engine A) | `nuclear-fusion/scene.mjs`, `model.mjs`, `build.mjs` | `nuclear-fusion/dist/nuclear-fusion.html` |
| Manim | `nr-v2x-sidelink` | `/manim` | `animations/nr-v2x-sidelink/scene.py` | `Visualize-outputs/animations/nr-v2x-sidelink.mp4` |
| Manim | `riemann-hypothesis` | `/manim` | `animations/riemann-hypothesis/scene.py` | `Visualize-outputs/animations/riemann-hypothesis.mp4` |
| wgpu Shaders | `nr-v2x-sidelink` | `/wgpu-shaders` | `videos-gpu/nr-v2x-sidelink/scene.wgsl` | `Visualize-outputs/videos-gpu/nr-v2x-sidelink.mp4` |
| Remotion | `nr-v2x-sidelink` | `/remotion` | `videos-react/nr-v2x-sidelink/src/` | `Visualize-outputs/videos-react/nr-v2x-sidelink.mp4` |
| Three.js | `nr-v2x-sidelink` | `/threejs` | `videos3d/nr-v2x-sidelink/scene.mjs` | `Visualize-outputs/videos3d/nr-v2x-sidelink.mp4` |

---

## Quick Start on a New Machine

1. **Clone the repo** into a local non-synced folder (do not place inside Google Drive):
   ```bash
   git clone https://github.com/leichenrd/visualize.git
   ```
2. **Configure your local Google Drive output path** (never committed to Git):
   ```bash
   cp .env.example .env.local
   # Edit VISUALIZE_OUT_DIR to point to your OS's local My Drive/AGY/Visualize-outputs path
   ```
3. **Export finished `final.mp4` renders to Google Drive:**
   ```bash
   python scripts/export_mp4.py --dry-run
   python scripts/export_mp4.py
   ```
   Output files are organized as `<VISUALIZE_OUT_DIR>/<category>/<topic>.mp4`.

---

## Building / Rendering by Toolchain

### Interactive HTML Explainers (`/visualize`)
- Requires `Node.js >= 24`, Google Chrome/Chromium, and the external `visualize` skill installed at `~/.gemini/config/skills/visualize` (or override via `VISUALIZE_SKILL_DIR`).
- `scripts/visualize-skill.mjs` resolves the skill path automatically on Windows and macOS — no hardcoded OS paths needed.
- Rebuild any explainer (embeds tracked `voice.json` narration automatically):
  ```bash
  node el-nino/build.mjs
  node skyscraper/build.mjs
  node nuclear-fusion/build.mjs
  ```

### Manim (`/manim`)
- Uses `uv` (`uv run --with manim`) and `ffmpeg`.
- Note: On Windows machines without LaTeX/MiKTeX, scenes use `Text()` + geometric primitives instead of `MathTex`/`Tex`.

### GPU Shaders (`/wgpu-shaders`)
- **Windows (without VS Build Tools C++):** use `rustup` toolchain `stable-x86_64-pc-windows-gnu` plus Scoop `mingw` on `PATH` (Vulkan backend).
- **macOS:** default Rust stable + Metal works natively.

### Remotion (`/remotion`) & Three.js (`/threejs`)
- Run `npm install` locally inside `videos-react/nr-v2x-sidelink/` or `videos3d/nr-v2x-sidelink/` (`node_modules/` is gitignored).

---

## Animation Audio Convention

Default background music track: `backgroundmusic.mp3` at repo root (`44.1 kHz`, stereo MP3, `184.69 s`).

Standard `ffmpeg` post-mux (no video re-encode):
```bash
ffmpeg -i input.mp4 -stream_loop -1 -i backgroundmusic.mp3 \
  -map 0:v:0 -map 1:a:0 -c:v copy \
  -af "atrim=0:<DUR>,asetpts=PTS-STARTPTS,loudnorm=I=-18:TP=-2:LRA=11,afade=t=in:st=0:d=1.5,afade=t=out:st=<DUR-3>:d=3.0" \
  -c:a aac -b:a 192k -ar 44100 -ac 2 -shortest -movflags +faststart final.mp4
```
If voiceover narration is present, duck the background music beneath speech.
