import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

/**
 * Resolve the local `visualize` skill directory across Windows and macOS.
 * Priority: VISUALIZE_SKILL_DIR env var -> ~/.gemini/config/skills/visualize
 */
export function resolveVisualizeSkillDir() {
  const candidates = [
    process.env.VISUALIZE_SKILL_DIR,
    join(homedir(), ".gemini", "config", "skills", "visualize"),
  ].filter(Boolean);

  for (const dir of candidates) {
    const abs = resolve(dir);
    if (existsSync(join(abs, "package.json"))) {
      return abs;
    }
  }

  throw new Error(
    "Could not locate the `visualize` skill directory. " +
      "Clone Aaryan1524/Visualize to ~/.gemini/config/skills/visualize or set VISUALIZE_SKILL_DIR."
  );
}
