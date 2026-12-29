// NR V2X Sidelink (PC5 Unicast / Groupcast) — Cooperative Driving with HARQ & Sensor Sharing
// Contract: vs_main emits a fullscreen triangle; fs_main is a pure function of (uv, u.time).
// Seamless 10.0s loop at 1920x1080 60fps.

struct Params {
    time: f32,
    width: f32,
    height: f32,
};

@group(0) @binding(0) var<uniform> u: Params;

struct VsOut {
    @builtin(position) pos: vec4f,
    @location(0) uv: vec2f,
};

@vertex
fn vs_main(@builtin(vertex_index) i: u32) -> VsOut {
    var p = array<vec2f, 3>(
        vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0),
    );
    var out: VsOut;
    out.pos = vec4f(p[i], 0.0, 1.0);
    out.uv = p[i] * 0.5 + 0.5;
    return out;
}

const PI: f32 = 3.14159265;
const TAU: f32 = 6.28318531;
const DURATION: f32 = 10.0;

// Highway lane centers in aspect-corrected centered space (y in [-0.5, 0.5])
const LANE_TOP: f32 = 0.255;
const LANE_MID: f32 = 0.060;
const LANE_BOT: f32 = -0.135;
const ROAD_TOP: f32 = 0.375;
const ROAD_BOT: f32 = -0.255;

// Signature palette (linear-ish HDR pre-tonemap colors)
const COL_TEAL: vec3f    = vec3f(0.08, 0.96, 0.78);
const COL_CYAN: vec3f    = vec3f(0.04, 0.84, 1.00);
const COL_NACK: vec3f    = vec3f(1.00, 0.34, 0.20);
const COL_AMBER: vec3f   = vec3f(1.00, 0.68, 0.14);
const COL_ACK: vec3f     = vec3f(0.14, 1.00, 0.54);
const COL_MAGENTA: vec3f = vec3f(0.92, 0.24, 0.95);
const COL_VIOLET: vec3f  = vec3f(0.62, 0.30, 1.00);
const COL_HAZARD: vec3f  = vec3f(1.00, 0.24, 0.18);
const COL_WHITE: vec3f   = vec3f(0.96, 0.99, 1.00);

// ---------- Safe SDF & Math Helpers (NEVER use reversed smoothstep!) ----------

fn mod_f(x: f32, y: f32) -> f32 {
    return x - y * floor(x / y);
}

fn soft_pulse(center: f32, half_w: f32, x: f32) -> f32 {
    return 1.0 - smoothstep(0.0, half_w, abs(x - center));
}

fn window_fade(a: f32, b: f32, c: f32, d: f32, x: f32) -> f32 {
    return smoothstep(a, b, x) * (1.0 - smoothstep(c, d, x));
}

fn rot2(a: f32) -> mat2x2f {
    let c = cos(a);
    let s = sin(a);
    // WGSL mat2x2f is column-major: col0=(c, s), col1=(-s, c) is standard CCW rotation
    return mat2x2f(c, s, -s, c);
}

fn sd_round_box(p: vec2f, b: vec2f, r: f32) -> f32 {
    let q = abs(p) - b + vec2f(r);
    return length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0) - r;
}

fn sd_box(p: vec2f, b: vec2f) -> f32 {
    let d = abs(p) - b;
    return length(max(d, vec2f(0.0))) + min(max(d.x, d.y), 0.0);
}

fn sd_segment(p: vec2f, a: vec2f, b: vec2f) -> vec2f {
    // returns vec2f(distance, t_along_segment [0..1])
    let pa = p - a;
    let ba = b - a;
    let h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
    return vec2f(length(pa - ba * h), h);
}

fn hash21(p: vec2f) -> f32 {
    let q = fract(p * vec2f(123.34, 456.21));
    let r = q + dot(q, q + 45.32);
    return fract(r.x * r.y);
}

// Quadratic Bezier point at u in [0, 1]
fn qbez(a: vec2f, c: vec2f, b: vec2f, s: f32) -> vec2f {
    let inv = 1.0 - s;
    return inv * inv * a + 2.0 * inv * s * c + s * s * b;
}

// Approximate distance + parameter to a quadratic Bezier (8 segments, flat cost)
fn sd_qbez(p: vec2f, a: vec2f, c: vec2f, b: vec2f) -> vec2f {
    var best_d = 1e6;
    var best_s = 0.0;
    var prev = a;
    for (var i: i32 = 1; i <= 8; i = i + 1) {
        let s1 = f32(i) / 8.0;
        let s0 = f32(i - 1) / 8.0;
        let curr = qbez(a, c, b, s1);
        let seg = sd_segment(p, prev, curr);
        if (seg.x < best_d) {
            best_d = seg.x;
            best_s = mix(s0, s1, seg.y);
        }
        prev = curr;
    }
    return vec2f(best_d, best_s);
}

// ---------- Cooperative Driving Kinematics (pure functions of t) ----------

fn shift_v0_env(t: f32) -> f32 {
    return window_fade(5.75, 6.65, 7.95, 8.85, t);
}

fn shift_v1_env(t: f32) -> f32 {
    return window_fade(5.95, 6.90, 8.05, 8.95, t);
}

fn yield_gap_env(t: f32) -> f32 {
    return window_fade(5.25, 6.20, 8.70, 9.75, t);
}

fn pos_v0(t: f32) -> vec2f {
    let phase = t / DURATION;
    let x = 0.08 + 0.016 * sin(TAU * phase);
    let y = mix(LANE_MID, LANE_TOP, shift_v0_env(t));
    return vec2f(x, y);
}

fn pos_v1(t: f32) -> vec2f {
    let phase = t / DURATION;
    let x = -0.34 + 0.012 * sin(TAU * phase + 0.8);
    let y = mix(LANE_MID, LANE_TOP, shift_v1_env(t));
    return vec2f(x, y);
}

fn pos_v2(t: f32) -> vec2f {
    let x = 0.34 + 0.14 * yield_gap_env(t);
    return vec2f(x, LANE_TOP);
}

fn pos_v3(t: f32) -> vec2f {
    let x = -0.18 - 0.44 * yield_gap_env(t);
    return vec2f(x, LANE_TOP);
}

fn pos_v4(t: f32) -> vec2f {
    let phase = t / DURATION;
    let x = -0.06 + 0.026 * sin(TAU * phase + 1.5);
    return vec2f(x, LANE_BOT);
}

fn pos_hazard(t: f32) -> vec2f {
    let x = 1.04
        - 0.48 * smoothstep(0.20, 1.80, t)
        - 0.22 * smoothstep(1.80, 6.15, t)
        - 1.46 * smoothstep(6.15, 8.05, t);
    return vec2f(x, LANE_MID);
}

// Compute gentle steering heading for lane-changing vehicles using forward speed scale
fn heading_from_pos(pos_fn_a: vec2f, pos_fn_b: vec2f, dt: f32) -> f32 {
    let dy = (pos_fn_b.y - pos_fn_a.y) / dt;
    // Assume highway cruise speed ~0.55 units/s for realistic steering angle
    return clamp(atan2(dy, 0.55) * 0.85, -0.34, 0.34);
}

// ---------- Stylized Top-Down Autonomous Vehicle Renderer ----------

fn draw_vehicle(
    bg: vec3f,
    p: vec2f,
    center: vec2f,
    angle: f32,
    px: f32,
    rim_col: vec3f,
    body_tint: vec3f,
    antenna_col: vec3f,
    antenna_pulse: f32,
    brake_strength: f32,
    is_hazard: f32,
    blink_val: f32,
) -> vec3f {
    var col = bg;
    let lp = rot2(-angle) * (p - center);
    if (abs(lp.x) > 0.30 || abs(lp.y) > 0.14) { return bg; }

    // Subtle ground ambient drop shadow darkening asphalt cleanly
    let d_shadow = sd_round_box(lp - vec2f(-0.004, -0.005), vec2f(0.064, 0.030), 0.012);
    let shadow = 1.0 - smoothstep(0.0, 0.022, d_shadow);
    col *= 1.0 - 0.58 * shadow;

    // Headlight warm cones (suppressed for stalled hazard)
    let hl_mask = (1.0 - is_hazard) * smoothstep(0.048, 0.062, lp.x) * (1.0 - smoothstep(0.062, 0.27, lp.x));
    let spread = 0.016 + max(lp.x - 0.055, 0.0) * 0.28;
    let cone_l = 1.0 - smoothstep(spread * 0.2, spread, abs(lp.y - 0.018));
    let cone_r = 1.0 - smoothstep(spread * 0.2, spread, abs(lp.y + 0.018));
    let hl_fade = (1.0 - smoothstep(0.058, 0.26, lp.x));
    col += vec3f(0.45, 0.42, 0.32) * hl_mask * hl_fade * clamp(cone_l + cone_r, 0.0, 1.2) * 0.42;

    // Chassis SDF
    let half_sz = vec2f(0.060, 0.027);
    let d_body = sd_round_box(lp, half_sz, 0.011);
    let aa = max(px * 1.4, 0.0014);
    let body_fill = 1.0 - smoothstep(-aa, aa, d_body);
    let rim_line = 1.0 - smoothstep(0.0, aa * 1.9, abs(d_body));
    let rim_glow = (1.0 - smoothstep(0.0, 0.024, abs(d_body))) * (0.28 + 0.44 * antenna_pulse);

    // Aerodynamic top shading across chassis
    let hood_grad = smoothstep(-0.060, 0.060, lp.x);
    let roof_ridge = 1.0 - smoothstep(0.0, 0.022, abs(lp.y));
    var chassis = mix(body_tint * 0.72, body_tint * 1.22, hood_grad) * (0.90 + 0.18 * roof_ridge);

    // Subtle dark tinted cabin / windshield / rear glass
    let d_cabin = sd_round_box(lp - vec2f(-0.006, 0.0), vec2f(0.032, 0.020), 0.007);
    let cabin_fill = 1.0 - smoothstep(-aa, aa, d_cabin);
    let d_roof = sd_round_box(lp - vec2f(-0.009, 0.0), vec2f(0.019, 0.015), 0.005);
    let roof_fill = 1.0 - smoothstep(-aa, aa, d_roof);
    let glass_col = mix(vec3f(0.014, 0.026, 0.048), rim_col * 0.24, 0.45 + 0.35 * smoothstep(-0.01, 0.025, lp.x));
    chassis = mix(chassis, glass_col, cabin_fill * 0.94);
    chassis = mix(chassis, body_tint * 1.12 + rim_col * 0.10, roof_fill * 0.90);

    // Subtle front hood crease & windshield glint
    let d_glint = sd_segment(lp, vec2f(0.014, -0.014), vec2f(0.014, 0.014)).x;
    chassis += rim_col * 0.28 * (1.0 - smoothstep(0.0, 0.0035, d_glint));

    // Tiny side mirrors
    let dm_l = sd_round_box(lp - vec2f(0.016, 0.0295), vec2f(0.006, 0.0035), 0.0018);
    let dm_r = sd_round_box(lp - vec2f(0.016, -0.0295), vec2f(0.006, 0.0035), 0.0018);
    let mirrors = 1.0 - smoothstep(-aa, aa, min(dm_l, dm_r));

    col = mix(col, body_tint * 0.92, mirrors);
    col += rim_col * rim_glow * 0.50;
    col = mix(col, chassis, body_fill);
    col += rim_col * rim_line * (0.78 + 0.38 * antenna_pulse);

    // Front headlight LED bars
    let d_hl_l = sd_segment(lp, vec2f(0.056, 0.012), vec2f(0.056, 0.021)).x;
    let d_hl_r = sd_segment(lp, vec2f(0.056, -0.021), vec2f(0.056, -0.012)).x;
    let hl_bar = 1.0 - smoothstep(0.0, 0.0045, min(d_hl_l, d_hl_r));
    col += vec3f(1.0, 0.96, 0.82) * hl_bar * (1.0 - is_hazard) * 1.1;

    // Rear tail / brake light bars
    let d_tl_l = sd_segment(lp, vec2f(-0.056, 0.011), vec2f(-0.056, 0.021)).x;
    let d_tl_r = sd_segment(lp, vec2f(-0.056, -0.021), vec2f(-0.056, -0.011)).x;
    let d_tl = min(d_tl_l, d_tl_r);
    let tl_core = 1.0 - smoothstep(0.0, 0.0042, d_tl);
    let tl_glow = 1.0 - smoothstep(0.0, 0.022, d_tl);
    let brake_boost = 0.55 + 1.15 * brake_strength;
    col += vec3f(1.0, 0.14, 0.10) * (tl_core * brake_boost + tl_glow * 0.25 * brake_boost) * (1.0 - is_hazard);

    if (is_hazard > 0.5) {
        // 4-corner pulsing amber hazard blinkers
        let p_fl = length(lp - vec2f(0.052, 0.022));
        let p_fr = length(lp - vec2f(0.052, -0.022));
        let p_rl = length(lp - vec2f(-0.052, 0.022));
        let p_rr = length(lp - vec2f(-0.052, -0.022));
        let d_bl = min(min(p_fl, p_fr), min(p_rl, p_rr));
        let bl_core = 1.0 - smoothstep(0.0, 0.0085, d_bl);
        let bl_glow = 1.0 - smoothstep(0.0, 0.036, d_bl);
        col += COL_AMBER * (bl_core * 1.35 + bl_glow * 0.55) * blink_val;

        // Hazard warning triangle on roof (points UP like standard automotive warning sign)
        let tp = lp - vec2f(0.0, 0.0);
        let tri_e = min(
            min(sd_segment(tp, vec2f(0.0, 0.0125), vec2f(-0.013, -0.0095)).x,
                sd_segment(tp, vec2f(-0.013, -0.0095), vec2f(0.013, -0.0095)).x),
            sd_segment(tp, vec2f(0.013, -0.0095), vec2f(0.0, 0.0125)).x
        );
        col += COL_AMBER * (1.0 - smoothstep(0.0, 0.0032, tri_e)) * (0.65 + 0.55 * blink_val);
    } else {
        // Roof V2X PC5 antenna beacon + status halo
        let d_ant = length(lp - vec2f(-0.008, 0.0));
        let ant_core = 1.0 - smoothstep(0.0, 0.0065, d_ant);
        let ant_ring = 1.0 - smoothstep(0.0, 0.0035, abs(d_ant - (0.012 + 0.014 * antenna_pulse)));
        let ant_glow = 1.0 - smoothstep(0.0, 0.034, d_ant);
        col += antenna_col * (ant_core * (0.85 + 0.85 * antenna_pulse) + ant_glow * (0.20 + 0.55 * antenna_pulse));
        col += antenna_col * ant_ring * antenna_pulse * 0.65;
    }

    return col;
}

// ---------- RF Link, Traveling Packet & Expanding Wave Helpers ----------

fn draw_packet_capsule(p: vec2f, pos: vec2f, dir: vec2f, col_in: vec3f, scale: f32) -> vec3f {
    let d_perp = dot(p - pos, vec2f(-dir.y, dir.x));
    let d_para = dot(p - pos, dir);
    let lp = vec2f(d_para, d_perp);
    let d_cap = sd_round_box(lp, vec2f(0.022 * scale, 0.0075 * scale), 0.007 * scale);
    let core = 1.0 - smoothstep(0.0, 0.004 * scale, d_cap);
    let glow = 1.0 - smoothstep(0.0, 0.028 * scale, d_cap);
    // Elongated wake tail behind packet
    let tail_x = clamp(-d_para / (0.095 * scale), 0.0, 1.0);
    let tail_mask = smoothstep(0.0, 0.01, -d_para) * (1.0 - smoothstep(0.0, 0.095 * scale, -d_para));
    let tail_w = (1.0 - smoothstep(0.0, mix(0.010, 0.002, tail_x) * scale, abs(d_perp))) * (1.0 - tail_x);
    return mix(col_in, COL_WHITE, 0.55) * core * 1.45
        + col_in * glow * 0.62
        + col_in * tail_mask * tail_w * 0.55;
}

fn draw_rf_arc(
    p: vec2f,
    a: vec2f,
    ctrl: vec2f,
    b: vec2f,
    prog: f32,
    env: f32,
    col_in: vec3f,
    width: f32,
    dashed: f32,
    t: f32,
) -> vec3f {
    if (env <= 0.001) { return vec3f(0.0); }
    let res = sd_qbez(p, a, ctrl, b);
    let d = res.x;
    let s = res.y;
    let line = 1.0 - smoothstep(0.0, width, d);
    let glow = 1.0 - smoothstep(0.0, width * 5.2, d);
    var pattern = 1.0;
    if (dashed > 0.5) {
        pattern = smoothstep(0.15, 0.45, sin((s * 22.0 - t * 8.0) * 1.0));
    }
    let guide = col_in * (line * 0.50 * (0.45 + 0.55 * pattern) + glow * 0.14) * env;

    // Traveling packet pulse
    var pkt = vec3f(0.0);
    if (prog >= -0.05 && prog <= 1.05) {
        let sc = clamp(prog, 0.0, 1.0);
        let p_pos = qbez(a, ctrl, b, sc);
        let p_next = qbez(a, ctrl, b, min(sc + 0.02, 1.0));
        let p_prev = qbez(a, ctrl, b, max(sc - 0.02, 0.0));
        let tang = normalize(p_next - p_prev + vec2f(1e-5, 0.0));
        let p_env = env * smoothstep(-0.04, 0.08, prog) * (1.0 - smoothstep(0.92, 1.04, prog));
        pkt = draw_packet_capsule(p, p_pos, tang, col_in, 1.0) * p_env;
    }
    return guide + pkt;
}

fn draw_expanding_ring(p: vec2f, center: vec2f, radius: f32, thick: f32, env: f32, col_in: vec3f) -> vec3f {
    if (env <= 0.001) { return vec3f(0.0); }
    let d = abs(length(p - center) - radius);
    let core = 1.0 - smoothstep(0.0, thick, d);
    let glow = 1.0 - smoothstep(0.0, thick * 6.0, d);
    return col_in * (core * 0.90 + glow * 0.25) * env;
}

// ---------- Detection Reticle Box (Corner Brackets) ----------

fn draw_reticle(p: vec2f, center: vec2f, half_sz: vec2f, env: f32, col_in: vec3f, t: f32) -> vec3f {
    if (env <= 0.001) { return vec3f(0.0); }
    let pulse = 1.0 + 0.06 * sin(t * 14.0);
    let q = abs(p - center) - half_sz * pulse;
    let d_box = length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0);
    let corner_x = smoothstep(half_sz.x * 0.44, half_sz.x * 0.54, abs(p.x - center.x));
    let corner_y = smoothstep(half_sz.y * 0.34, half_sz.y * 0.46, abs(p.y - center.y));
    let corner_mask = corner_x * corner_y;
    let edge = (1.0 - smoothstep(0.0, 0.004, abs(d_box))) * corner_mask;
    let glow = (1.0 - smoothstep(0.0, 0.020, abs(d_box))) * corner_mask;
    let fill = (1.0 - smoothstep(0.0, 0.003, d_box)) * 0.14;
    return col_in * (edge * 1.25 + glow * 0.45 + fill) * env;
}

// ---------- Bottom NR Sidelink OFDM Resource Pool Strip ----------

fn draw_resource_grid(p: vec2f, phase: f32, t: f32, px: f32) -> vec3f {
    let g_half = vec2f(0.77, 0.066);
    let g_center = vec2f(0.0, -0.392);
    let lp = p - g_center;
    let d_panel = sd_round_box(lp, g_half + vec2f(0.022, 0.014), 0.014);

    if (d_panel > 0.06) { return vec3f(0.0); }

    var col = vec3f(0.0);
    let panel_fill = 1.0 - smoothstep(-px, px, d_panel);
    let panel_edge = 1.0 - smoothstep(0.0, 0.0038, abs(d_panel));
    let panel_glow = 1.0 - smoothstep(0.0, 0.032, abs(d_panel));

    // Dark glass container
    let bg = mix(vec3f(0.016, 0.026, 0.048), vec3f(0.028, 0.046, 0.080), smoothstep(-0.08, 0.08, lp.y));
    col += bg * panel_fill;
    col += vec3f(0.16, 0.34, 0.56) * (panel_edge * 0.65 + panel_glow * 0.16);

    // Subtle left-side channel band indicator pills (PSCCH / PSSCH / PSFCH)
    let ind_x = -g_half.x - 0.011;
    let r_h = (g_half.y * 2.0) / 4.0;
    for (var row: i32 = 0; row < 4; row = row + 1) {
        let ry = g_half.y - (f32(row) + 0.5) * r_h;
        var band_c = COL_CYAN;
        if (row == 0) { band_c = COL_TEAL; }       // PSCCH (Control / SCI)
        if (row == 1) { band_c = COL_CYAN; }       // PSSCH (Data Subchannel 1)
        if (row == 2) { band_c = COL_MAGENTA; }    // PSSCH (Data Subchannel 2)
        if (row == 3) { band_c = COL_ACK; }        // PSFCH (HARQ Feedback)
        let di = sd_round_box(lp - vec2f(ind_x, ry), vec2f(0.004, r_h * 0.34), 0.002);
        col += band_c * (1.0 - smoothstep(0.0, 0.0025, di)) * 0.85;
    }

    // 24 time slots x 4 frequency rows
    let n_cols = 24.0;
    let n_rows = 4.0;
    let inside = 1.0 - smoothstep(-px, px, sd_box(lp, g_half));
    if (inside > 0.01) {
        let uv_g = (lp + g_half) / (g_half * 2.0); // x in [0,1], y in [0,1] bottom->top
        let fx = uv_g.x * n_cols;
        let fy = (1.0 - uv_g.y) * n_rows; // row 0 at top (PSCCH), row 3 at bottom (PSFCH)
        let ci = i32(floor(clamp(fx, 0.0, n_cols - 0.001)));
        let ri = i32(floor(clamp(fy, 0.0, n_rows - 0.001)));
        let cell_p = vec2f(fract(fx) - 0.5, fract(fy) - 0.5);
        let d_cell = sd_round_box(cell_p, vec2f(0.41, 0.35), 0.09);
        let cell_fill = 1.0 - smoothstep(-0.02, 0.03, d_cell);
        let cell_rim = 1.0 - smoothstep(0.0, 0.08, abs(d_cell));

        // Base inactive resource block
        var blk_col = vec3f(0.045, 0.075, 0.125);
        var blk_int = 0.45;

        // Time-synced NR Sidelink allocation map matching Acts 1-4
        // Act 1 (0.0-3.0s -> cols 0..6): CPM Sensing & Sensor Sharing
        if (ci >= 1 && ci <= 5) {
            if (ri == 0 && (ci == 1 || ci == 3 || ci == 5)) {
                blk_col = COL_TEAL; blk_int = 1.15;
            } else if (ri == 1 && ci >= 2 && ci <= 5) {
                blk_col = COL_TEAL; blk_int = 0.92;
            }
        }
        // Act 2 (2.4-5.4s -> cols 6..12): Unicast + HARQ NACK + Retx + ACK
        if (ci == 6 || ci == 7) {
            if (ri == 0) { blk_col = COL_CYAN; blk_int = 1.10; }
            if (ri == 1) { blk_col = COL_CYAN; blk_int = 1.25; }
        }
        if (ci == 8) {
            if (ri == 1) { blk_col = COL_AMBER; blk_int = 0.85; } // Faded attempt
            if (ri == 3) { blk_col = COL_NACK; blk_int = 1.35; }  // PSFCH NACK
        }
        if (ci == 9) {
            if (ri == 3) { blk_col = COL_NACK; blk_int = 1.15; }  // PSFCH NACK hold
        }
        if (ci == 10 || ci == 11) {
            if (ri == 0) { blk_col = mix(COL_CYAN, COL_WHITE, 0.45); blk_int = 1.20; }
            if (ri == 1) { blk_col = mix(COL_CYAN, COL_WHITE, 0.55); blk_int = 1.38; } // Boosted HARQ Retx
        }
        if (ci == 12) {
            if (ri == 3) { blk_col = COL_ACK; blk_int = 1.40; }   // PSFCH ACK
        }
        // Act 3 (5.1-8.2s -> cols 13..19): Groupcast + Multi-UE ACK + Cooperative Maneuver
        if (ci >= 13 && ci <= 15) {
            if (ri == 0) { blk_col = COL_VIOLET; blk_int = 1.20; }
            if (ri == 1 || ri == 2) { blk_col = COL_MAGENTA; blk_int = 1.32; } // Wide Groupcast PSSCH
        }
        if (ci >= 15 && ci <= 17) {
            if (ri == 3) { blk_col = COL_ACK; blk_int = 1.38; } // Multi-UE PSFCH ACK cluster
        }
        if (ci == 18 || ci == 19) {
            if (ri == 0) { blk_col = COL_CYAN; blk_int = 1.05; }
            if (ri == 2) { blk_col = mix(COL_TEAL, COL_CYAN, 0.5); blk_int = 1.12; } // Maneuver sync
        }
        // Act 4 (8.2-10.0s -> cols 20..23): Harmonized cruise keep-alive
        if (ci == 21 || ci == 23) {
            if (ri == 0) { blk_col = COL_TEAL; blk_int = 0.85; }
            if (ri == 1) { blk_col = COL_CYAN; blk_int = 0.72; }
            if (ri == 3 && ci == 23) { blk_col = COL_ACK; blk_int = 0.82; }
        }

        // Playhead proximity brightening (active slots illuminate as playhead passes, then settle)
        let slot_center = (f32(ci) + 0.5) / n_cols;
        let passed = smoothstep(-0.02, 0.015, phase - slot_center);
        let at_head = soft_pulse(slot_center, 0.055, phase);
        let time_gain = 0.34 + 0.46 * passed + 0.85 * at_head;
        let is_alloc = smoothstep(0.55, 0.80, blk_int);
        let final_gain = mix(0.65, time_gain, is_alloc);

        // Subtle pulse shimmer on active allocated blocks
        let pulse_sh = 1.0 + 0.08 * sin(t * 6.0 + f32(ci) * 0.7) * is_alloc;
        let cell_col = blk_col * final_gain * pulse_sh * (cell_fill * blk_int + cell_rim * 0.25 * is_alloc);
        col += cell_col * inside;

        // Horizontal subtle separator between PSCCH / PSSCH / PSFCH bands
        let sep_y1 = abs(lp.y - g_half.y * 0.5);
        let sep_y2 = abs(lp.y + g_half.y * 0.5);
        let sep = 1.0 - smoothstep(0.0, 0.0022, min(sep_y1, sep_y2));
        col += vec3f(0.22, 0.42, 0.68) * sep * 0.38 * inside;
    }

    // Sweeping luminous vertical playhead line
    let ph_x = mix(-g_half.x, g_half.x, phase);
    let d_ph = abs(lp.x - ph_x);
    let ph_mask = 1.0 - smoothstep(g_half.y, g_half.y + 0.020, abs(lp.y));
    let ph_line = 1.0 - smoothstep(0.0, 0.0032, d_ph);
    let ph_glow = 1.0 - smoothstep(0.0, 0.026, d_ph);
    col += (COL_WHITE * ph_line * 1.15 + COL_CYAN * ph_glow * 0.45) * ph_mask;

    return col;
}

// ---------- Top 4-Act Progress Pill Bar ----------

fn draw_top_acts(p: vec2f, t: f32, px: f32) -> vec3f {
    let y0 = 0.440;
    if (abs(p.y - y0) > 0.045) { return vec3f(0.0); }

    var col = vec3f(0.0);
    let pill_w = 0.105;
    let gap = 0.026;
    let total_w = 4.0 * (pill_w * 2.0) + 3.0 * gap;
    let start_x = -total_w * 0.5 + pill_w;

    for (var i: i32 = 0; i < 4; i = i + 1) {
        let cx = start_x + f32(i) * (pill_w * 2.0 + gap);
        let d = sd_round_box(p - vec2f(cx, y0), vec2f(pill_w, 0.0075), 0.0072);
        var act_col = COL_TEAL;
        var a_start = 0.0;
        var a_end = 2.6;
        if (i == 1) { act_col = COL_CYAN; a_start = 2.45; a_end = 5.35; }
        if (i == 2) { act_col = COL_MAGENTA; a_start = 5.15; a_end = 8.20; }
        if (i == 3) { act_col = COL_ACK; a_start = 8.05; a_end = 10.0; }

        let active_env = window_fade(a_start - 0.15, a_start + 0.20, a_end - 0.20, a_end + 0.15, t);
        let fill_prog = clamp((t - a_start) / max(a_end - a_start, 0.01), 0.0, 1.0);
        let bar_fill = 1.0 - smoothstep(-px, px, d);
        let bar_rim = 1.0 - smoothstep(0.0, 0.0026, abs(d));
        let bar_glow = 1.0 - smoothstep(0.0, 0.022, abs(d));

        // Base dim pill
        col += vec3f(0.06, 0.10, 0.17) * bar_fill;
        col += mix(vec3f(0.18, 0.30, 0.45), act_col, active_env) * bar_rim * (0.45 + 0.55 * active_env);

        // Progress fill inside pill
        let local_x = (p.x - (cx - pill_w)) / (pill_w * 2.0);
        let prog_mask = (1.0 - smoothstep(fill_prog - 0.01, fill_prog + 0.01, local_x)) * bar_fill;
        let done_dim = mix(0.38, 1.05, active_env);
        col += act_col * prog_mask * done_dim;
        col += act_col * bar_glow * 0.36 * active_env;
    }
    return col;
}

// ---------- Main Fragment Shader ----------

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4f {
    // Aspect-correct FIRST LINE (prevents ellipses on 16:9)
    let aspect = u.width / u.height;
    let px = 1.0 / u.height;
    let p = (in.uv - vec2f(0.5, 0.5)) * vec2f(aspect, 1.0);

    // Seamless 10.0s loop clock
    let t = mod_f(u.time, DURATION);
    let phase = t / DURATION;

    // 1. Deep Obsidian-Navy Atmospheric Canvas
    var col = mix(vec3f(0.010, 0.018, 0.038), vec3f(0.018, 0.034, 0.068), smoothstep(-0.5, 0.5, p.y));
    // Subtle deep radial glow centered behind platoon
    let bg_glow = exp(-dot(p - vec2f(0.0, 0.06), p - vec2f(0.0, 0.06)) * 2.2);
    col += vec3f(0.012, 0.034, 0.064) * bg_glow;

    // Faint tactical coordinate grid outside highway
    let bg_gx = abs(fract(p.x * 8.0) - 0.5);
    let bg_gy = abs(fract(p.y * 8.0) - 0.5);
    let bg_grid = 1.0 - smoothstep(0.0, 0.018, min(bg_gx, bg_gy));
    col += vec3f(0.03, 0.08, 0.14) * bg_grid * 0.16;

    // 2. Three-Lane Highway Band
    let in_road = smoothstep(ROAD_BOT - 0.004, ROAD_BOT + 0.002, p.y)
                * (1.0 - smoothstep(ROAD_TOP - 0.002, ROAD_TOP + 0.004, p.y));
    let road_grad = abs(p.y - LANE_MID) / 0.32;
    let asphalt = mix(vec3f(0.034, 0.056, 0.098), vec3f(0.022, 0.038, 0.070), clamp(road_grad, 0.0, 1.0));
    // Subtle scrolling road surface texture (seamless integer cycles over 10s)
    let scroll_speed = 0.60; // 0.60 * 10.0 = 6.0 units -> period 0.20 gives exactly 30 cycles!
    let tex_x = p.x + t * scroll_speed;
    let grain = hash21(vec2f(floor(tex_x * 45.0), floor(p.y * 45.0))) - 0.5;
    col = mix(col, asphalt + vec3f(0.006) * grain, in_road);

    // Shoulder hazard strips (slightly darker shoulders just outside rails)
    let sh_top = smoothstep(ROAD_TOP, ROAD_TOP + 0.003, p.y) * (1.0 - smoothstep(ROAD_TOP + 0.018, ROAD_TOP + 0.022, p.y));
    let sh_bot = smoothstep(ROAD_BOT - 0.022, ROAD_BOT - 0.018, p.y) * (1.0 - smoothstep(ROAD_BOT - 0.003, ROAD_BOT, p.y));
    col += vec3f(0.020, 0.036, 0.068) * (sh_top + sh_bot);

    // Crisp double outer highway rails
    let rail_t1 = 1.0 - smoothstep(0.0, 0.0030, abs(p.y - ROAD_TOP));
    let rail_t2 = 1.0 - smoothstep(0.0, 0.0022, abs(p.y - (ROAD_TOP + 0.014)));
    let rail_b1 = 1.0 - smoothstep(0.0, 0.0030, abs(p.y - ROAD_BOT));
    let rail_b2 = 1.0 - smoothstep(0.0, 0.0022, abs(p.y - (ROAD_BOT - 0.014)));
    let rails = rail_t1 + rail_b1 + (rail_t2 + rail_b2) * 0.48;
    let rail_glow = (1.0 - smoothstep(0.0, 0.028, abs(p.y - ROAD_TOP)))
                  + (1.0 - smoothstep(0.0, 0.028, abs(p.y - ROAD_BOT)));
    col += vec3f(0.16, 0.46, 0.72) * rails * 0.70 + vec3f(0.05, 0.24, 0.42) * rail_glow * 0.22;

    // Scrolling dashed lane dividers (y = 0.1575, -0.0375; exact period 0.20)
    let dash_phase = fract(tex_x / 0.20);
    let dash_mask = smoothstep(0.08, 0.12, dash_phase) * (1.0 - smoothstep(0.56, 0.60, dash_phase));
    let div_1 = 1.0 - smoothstep(0.0, 0.0028, abs(p.y - (LANE_MID + 0.0975)));
    let div_2 = 1.0 - smoothstep(0.0, 0.0028, abs(p.y - (LANE_MID - 0.0975)));
    col += vec3f(0.32, 0.56, 0.78) * (div_1 + div_2) * dash_mask * 0.52;

    // Subtle forward chevron flow ticks scrolling on outer rails
    let tick_phase = fract(tex_x / 0.20);
    let tick_m = 1.0 - smoothstep(0.0, 0.04, abs(tick_phase - 0.5));
    col += vec3f(0.12, 0.42, 0.65) * tick_m * (sh_top + sh_bot) * 0.35;

    // 3. Vehicle Kinematics
    let v0 = pos_v0(t);
    let v1 = pos_v1(t);
    let v2 = pos_v2(t);
    let v3 = pos_v3(t);
    let v4 = pos_v4(t);
    let hz = pos_hazard(t);

    let dt = 0.04;
    let ang0 = heading_from_pos(v0, pos_v0(mod_f(t + dt, DURATION)), dt);
    let ang1 = heading_from_pos(v1, pos_v1(mod_f(t + dt, DURATION)), dt);

    // Subtle ego-centered V2X range rings clipped cleanly inside the highway corridor
    let road_fx_clip = smoothstep(ROAD_BOT - 0.024, ROAD_BOT + 0.006, p.y)
                     * (1.0 - smoothstep(ROAD_TOP - 0.006, ROAD_TOP + 0.024, p.y));
    let r0 = length(p - v0);
    let rr1 = 1.0 - smoothstep(0.0, 0.0020, abs(r0 - 0.22));
    let rr2 = 1.0 - smoothstep(0.0, 0.0020, abs(r0 - 0.44));
    let rr3 = 1.0 - smoothstep(0.0, 0.0020, abs(r0 - 0.66));
    let ring_ang = atan2(p.y - v0.y, p.x - v0.x);
    let ring_dash = smoothstep(-0.1, 0.15, sin(ring_ang * 24.0 + t * 0.6283185));
    col += vec3f(0.10, 0.36, 0.55) * (rr1 + rr2 * 0.78 + rr3 * 0.55) * ring_dash * road_fx_clip * 0.40;

    // ---------- ACT 1 (0.3s – 3.0s): Collective Perception / Sensor Sharing (CPM) ----------
    let act1_env = window_fade(0.25, 0.65, 2.75, 3.25, t);
    if (act1_env > 0.001) {
        let dp = p - v0;
        let dist = length(dp);
        let ang = atan2(dp.y, dp.x) - ang0;
        let cone_half = 0.46; // ~26 deg half-angle
        let in_ang = 1.0 - smoothstep(cone_half * 0.78, cone_half, abs(ang));
        let in_rad = smoothstep(0.055, 0.09, dist) * (1.0 - smoothstep(0.54, 0.68, dist));
        let cone = in_ang * in_rad;

        // Animated sweeping LiDAR beam + concentric radar pulses
        let sweep_a = sin(t * 5.2) * (cone_half * 0.78);
        let sweep_line = 1.0 - smoothstep(0.0, 0.08, abs(ang - sweep_a));
        let scan_waves = 0.5 + 0.5 * sin(dist * 38.0 - t * 11.0);
        let edge_rays = 1.0 - smoothstep(0.0, 0.018, abs(abs(ang) - cone_half * 0.90));

        col += COL_TEAL * cone * (0.14 + 0.16 * scan_waves + 0.26 * sweep_line) * act1_env;
        col += COL_TEAL * edge_rays * in_rad * 0.42 * act1_env;
    }

    // Hazard detection lock-on reticle (stays subtly active through maneuver until hazard clears)
    let det_env = window_fade(1.10, 1.45, 7.65, 8.05, t);
    let det_col = mix(COL_HAZARD, COL_AMBER, 0.5 + 0.5 * sin(t * 10.0));
    col += draw_reticle(p, hz, vec2f(0.082, 0.044), det_env * (0.55 + 0.45 * act1_env), det_col, t);

    // Act 1 CPM Broadcast wave + See-Through Awareness vectors (occluded V1 & V4 -> hazard)
    let cpm_wave_env = window_fade(1.35, 1.65, 2.75, 3.20, t);
    if (cpm_wave_env > 0.001) {
        let w1 = mod_f(max(t - 1.35, 0.0) * 0.85, 1.0);
        let w2 = mod_f(max(t - 1.65, 0.0) * 0.85, 1.0);
        col += draw_expanding_ring(p, v0, 0.06 + w1 * 0.60, 0.0038, (1.0 - w1) * cpm_wave_env * road_fx_clip, COL_TEAL);
        col += draw_expanding_ring(p, v0, 0.06 + w2 * 0.60, 0.0032, (1.0 - w2) * cpm_wave_env * 0.72 * road_fx_clip, COL_TEAL);

        // See-through dashed vectors showing shared object perception reaching V1 and V4
        let see_env = window_fade(1.65, 2.05, 2.85, 3.30, t);
        let ctrl1 = mix(v1, hz, 0.5) + vec2f(0.0, -0.095);
        col += draw_rf_arc(p, v1, ctrl1, hz, (t - 1.65) * 0.95, see_env * 0.72, COL_TEAL, 0.0028, 1.0, t);
        let ctrl4 = mix(v4, hz, 0.5) + vec2f(0.06, -0.04);
        col += draw_rf_arc(p, v4, ctrl4, hz, (t - 1.75) * 0.95, see_env * 0.55, COL_TEAL, 0.0024, 1.0, t);
    }

    // ---------- ACT 2 (2.4s – 5.4s): PC5 Unicast + HARQ NACK / Retx / ACK ----------
    let act2_env = window_fade(2.40, 2.70, 5.15, 5.55, t);
    var v1_harq_col = COL_CYAN;
    var v1_harq_pulse = 0.0;
    var v0_retx_pulse = 0.0;

    if (act2_env > 0.001) {
        // Directed electric-cyan Unicast carrier wave beam (V0 -> V1)
        let seg_u = sd_segment(p, v0, v1);
        let beam_dir = normalize(v1 - v0);
        let beam_nrm = vec2f(-beam_dir.y, beam_dir.x);
        let signed_d = dot(p - v0, beam_nrm);
        let in_beam = smoothstep(0.0, 0.06, seg_u.y) * (1.0 - smoothstep(0.94, 1.0, seg_u.y));
        let wave_off = sin(seg_u.y * 28.0 + t * 18.0) * 0.008;
        let beam_core = 1.0 - smoothstep(0.0, 0.0040, abs(signed_d - wave_off));
        let beam_glow = 1.0 - smoothstep(0.0, 0.032, seg_u.x);
        let beam_tint = mix(COL_CYAN, COL_WHITE, 0.25 * window_fade(4.05, 4.20, 4.65, 4.85, t));
        col += beam_tint * (beam_core * 0.72 + beam_glow * 0.28) * in_beam * act2_env;

        // 2a: Initial Unicast packet (2.55 -> 3.35) + mid-channel amber fade/interference burst
        let pkt1_prog = (t - 2.55) / 0.80;
        let fade_env = window_fade(2.90, 3.06, 3.34, 3.55, t);
        if (pkt1_prog >= -0.05 && pkt1_prog <= 1.05) {
            let pkt1_pos = mix(v0, v1, clamp(pkt1_prog, 0.0, 1.0));
            let pkt1_col = mix(COL_CYAN, COL_AMBER, fade_env * 0.85);
            let pkt1_vis = smoothstep(-0.04, 0.08, pkt1_prog) * (1.0 - smoothstep(0.92, 1.04, pkt1_prog)) * (1.0 - 0.55 * fade_env);
            col += draw_packet_capsule(p, pkt1_pos, beam_dir, pkt1_col, 1.08) * pkt1_vis;
        }
        // RF interference / channel-fade burst crossing midpoint
        if (fade_env > 0.001) {
            let mid_uv = mix(v0, v1, 0.52);
            let d_int = length(p - mid_uv);
            let r_burst = 0.03 + (t - 2.90) * 0.14;
            let ring_i = 1.0 - smoothstep(0.0, 0.0045, abs(d_int - r_burst));
            let spark_ang = atan2(p.y - mid_uv.y, p.x - mid_uv.x);
            let jag = 0.55 + 0.45 * sin(spark_ang * 10.0 + t * 24.0);
            let core_i = 1.0 - smoothstep(0.0, 0.048, d_int);
            col += COL_AMBER * (ring_i * 0.95 * jag + core_i * 0.45) * fade_env;
        }

        // 2b: PSFCH HARQ-NACK return arc (V1 -> V0, bowed cleanly downward)
        let nack_ctrl = mix(v1, v0, 0.5) + vec2f(0.0, -0.085);
        let nack_env = window_fade(3.38, 3.50, 4.08, 4.26, t);
        let nack_prog = (t - 3.44) / 0.64;
        col += draw_rf_arc(p, v1, nack_ctrl, v0, nack_prog, nack_env, COL_NACK, 0.0038, 1.0, t);
        if (nack_env > 0.01) {
            v1_harq_col = COL_NACK;
            v1_harq_pulse = nack_env;
            let nr = 0.05 + clamp((t - 3.38) * 0.35, 0.0, 0.16);
            col += draw_expanding_ring(p, v1, nr, 0.0038, nack_env * (1.0 - smoothstep(3.38, 4.10, t)), COL_NACK);
        }

        // 2c: Boosted Double-Packet HARQ Redundancy Retransmission (4.12 -> 4.78)
        let retx_env = window_fade(4.08, 4.20, 4.72, 4.86, t);
        if (retx_env > 0.001) {
            v0_retx_pulse = retx_env;
            let rp1 = (t - 4.12) / 0.58;
            let rp2 = (t - 4.26) / 0.58;
            let retx_col = mix(COL_CYAN, COL_WHITE, 0.50);
            if (rp1 >= -0.04 && rp1 <= 1.04) {
                col += draw_packet_capsule(p, mix(v0, v1, clamp(rp1, 0.0, 1.0)), beam_dir, retx_col, 1.24)
                    * smoothstep(-0.04, 0.06, rp1) * (1.0 - smoothstep(0.94, 1.04, rp1));
            }
            if (rp2 >= -0.04 && rp2 <= 1.04) {
                col += draw_packet_capsule(p, mix(v0, v1, clamp(rp2, 0.0, 1.0)), beam_dir, COL_CYAN, 1.10)
                    * smoothstep(-0.04, 0.06, rp2) * (1.0 - smoothstep(0.94, 1.04, rp2));
            }
        }

        // 2d: PSFCH HARQ-ACK return arc (V1 -> V0, emerald confirmation!)
        let ack_env = window_fade(4.72, 4.84, 5.30, 5.50, t);
        let ack_prog = (t - 4.78) / 0.54;
        col += draw_rf_arc(p, v1, nack_ctrl, v0, ack_prog, ack_env, COL_ACK, 0.0040, 1.0, t);
        if (ack_env > 0.01) {
            v1_harq_col = COL_ACK;
            v1_harq_pulse = max(v1_harq_pulse, ack_env);
            let ar = 0.05 + clamp((t - 4.72) * 0.36, 0.0, 0.18);
            col += draw_expanding_ring(p, v1, ar, 0.0042, ack_env * (1.0 - smoothstep(4.72, 5.38, t)), COL_ACK);
        }
    }

    // ---------- ACT 3 (5.1s – 8.2s): PC5 Groupcast Zone-ID + Multi-UE ACK + Cooperative Merge ----------
    let gc_env = window_fade(5.10, 5.45, 7.60, 8.15, t);
    var v2_ack = 0.0;
    var v3_ack = 0.0;
    var v4_ack = 0.0;
    var consensus_glow = 0.0;

    if (gc_env > 0.001) {
        // Luminous violet-magenta Zone-ID segmented coverage boundary around V0
        let zone_r = 0.57 * smoothstep(5.10, 5.65, t);
        let d_zone = length(p - v0);
        let z_ang = atan2(p.y - v0.y, p.x - v0.x);
        let z_seg = smoothstep(-0.12, 0.16, sin(z_ang * 16.0 - t * 1.256637));
        let z_ring = 1.0 - smoothstep(0.0, 0.0045, abs(d_zone - zone_r));
        let z_glow = 1.0 - smoothstep(0.0, 0.036, abs(d_zone - zone_r));
        let z_fill = (1.0 - smoothstep(zone_r * 0.72, zone_r, d_zone)) * (1.0 - smoothstep(zone_r - 0.005, zone_r + 0.005, d_zone));
        col += mix(COL_VIOLET, COL_MAGENTA, 0.5 + 0.5 * sin(z_ang * 2.0 + t)) * (z_ring * z_seg * 0.92 + z_glow * 0.30) * gc_env * road_fx_clip;
        col += COL_VIOLET * z_fill * 0.12 * gc_env * road_fx_clip;

        // Expanding Groupcast RF wavefront arcs from V0
        let fw_env = window_fade(5.18, 5.40, 6.55, 6.95, t);
        if (fw_env > 0.001) {
            let gw1 = mod_f(max(t - 5.18, 0.0) * 1.05, 1.0);
            let gw2 = mod_f(max(t - 5.48, 0.0) * 1.05, 1.0);
            col += draw_expanding_ring(p, v0, 0.06 + gw1 * 0.52, 0.0042, (1.0 - gw1) * fw_env * road_fx_clip, COL_MAGENTA);
            col += draw_expanding_ring(p, v0, 0.06 + gw2 * 0.52, 0.0036, (1.0 - gw2) * fw_env * 0.80 * road_fx_clip, COL_VIOLET);
        }

        // 4 simultaneous fan-out Groupcast packets (V0 -> V1, V2, V3, V4)
        let fan_env = window_fade(5.22, 5.42, 6.25, 6.55, t);
        let fan_p = (t - 5.26) / 0.72;
        if (fan_env > 0.001) {
            col += draw_rf_arc(p, v0, mix(v0, v1, 0.5) + vec2f(0.0, 0.065), v1, fan_p, fan_env, COL_MAGENTA, 0.0034, 0.0, t);
            col += draw_rf_arc(p, v0, mix(v0, v2, 0.5) + vec2f(-0.04, 0.065), v2, fan_p, fan_env, COL_MAGENTA, 0.0034, 0.0, t);
            col += draw_rf_arc(p, v0, mix(v0, v3, 0.5) + vec2f(0.0, 0.075), v3, fan_p, fan_env, COL_VIOLET, 0.0034, 0.0, t);
            col += draw_rf_arc(p, v0, mix(v0, v4, 0.5) + vec2f(-0.06, 0.0), v4, fan_p, fan_env, COL_VIOLET, 0.0034, 0.0, t);
        }

        // Synchronized Multi-UE PSFCH HARQ-ACK convergence (V1..V4 -> V0)
        let mack_env = window_fade(5.96, 6.12, 6.95, 7.22, t);
        let mack_p = (t - 6.02) / 0.72;
        if (mack_env > 0.001) {
            col += draw_rf_arc(p, v1, mix(v1, v0, 0.5) + vec2f(0.0, -0.070), v0, mack_p, mack_env, COL_ACK, 0.0034, 1.0, t);
            col += draw_rf_arc(p, v2, mix(v2, v0, 0.5) + vec2f(0.04, -0.060), v0, mack_p, mack_env, COL_ACK, 0.0034, 1.0, t);
            col += draw_rf_arc(p, v3, mix(v3, v0, 0.5) + vec2f(0.0, -0.065), v0, mack_p, mack_env, COL_ACK, 0.0034, 1.0, t);
            col += draw_rf_arc(p, v4, mix(v4, v0, 0.5) + vec2f(0.06, 0.0), v0, mack_p, mack_env, COL_ACK, 0.0034, 1.0, t);
            v2_ack = mack_env;
            v3_ack = mack_env;
            v4_ack = mack_env;
            v1_harq_col = COL_ACK;
            v1_harq_pulse = max(v1_harq_pulse, mack_env);

            // Consensus emerald halo pulsing on V0 as ACKs arrive
            consensus_glow = window_fade(6.35, 6.62, 7.10, 7.55, t);
            if (consensus_glow > 0.001) {
                let cr = 0.06 + (t - 6.35) * 0.24;
                col += draw_expanding_ring(p, v0, cr, 0.0052, consensus_glow * (1.0 - smoothstep(6.35, 7.35, t)) * road_fx_clip, COL_ACK);
            }
        }
    }

    // Cooperative S-Curve Planned Maneuver Trajectory Ribbons (ahead of V0 & V1 into LANE_TOP)
    let traj_env = window_fade(5.55, 5.95, 7.80, 8.35, t);
    if (traj_env > 0.001) {
        let rib_c = mix(COL_CYAN, COL_ACK, 0.35);
        // Ribbon for V0 curving smoothly into LANE_TOP merge gap
        let r0_a = vec2f(v0.x + 0.05, LANE_MID);
        let r0_b = vec2f(v0.x + 0.34, LANE_TOP);
        let r0_ctrl = vec2f(v0.x + 0.18, mix(LANE_MID, LANE_TOP, 0.38));
        col += draw_rf_arc(p, r0_a, r0_ctrl, r0_b, mod_f(t * 1.1, 1.0), traj_env * 0.72 * (1.0 - shift_v0_env(t) * 0.65), rib_c, 0.0046, 1.0, t);

        // Ribbon for V1 curving smoothly into LANE_TOP behind V0
        let r1_a = vec2f(v1.x + 0.05, LANE_MID);
        let r1_b = vec2f(v1.x + 0.34, LANE_TOP);
        let r1_ctrl = vec2f(v1.x + 0.18, mix(LANE_MID, LANE_TOP, 0.35));
        col += draw_rf_arc(p, r1_a, r1_ctrl, r1_b, mod_f(t * 1.1 + 0.25, 1.0), traj_env * 0.66 * (1.0 - shift_v1_env(t) * 0.65), rib_c, 0.0042, 1.0, t);
    }

    // ---------- ACT 4 (8.2s – 10.0s) & Idle Cruise Keep-Alive Heartbeat ----------
    let keep_env = max(window_fade(8.20, 8.55, 9.75, 10.00, t), window_fade(0.0, 0.15, 0.40, 0.70, t));
    if (keep_env > 0.001) {
        let kp = mod_f(t * 0.80, 1.0);
        col += draw_rf_arc(p, v0, mix(v0, v1, 0.5) + vec2f(0.0, 0.03), v1, kp, keep_env * 0.46, COL_TEAL, 0.0028, 1.0, t);
        col += draw_rf_arc(p, v0, mix(v0, v2, 0.5), v2, mod_f(kp + 0.33, 1.0), keep_env * 0.38, COL_CYAN, 0.0026, 1.0, t);
        col += draw_rf_arc(p, v0, mix(v0, v4, 0.5), v4, mod_f(kp + 0.66, 1.0), keep_env * 0.35, COL_ACK, 0.0024, 1.0, t);
    }

    // 4. Draw Cooperative Vehicles & Stalled Hazard
    let v0_ant_col = mix(mix(COL_TEAL, COL_CYAN, act2_env), mix(COL_MAGENTA, COL_ACK, consensus_glow), gc_env);
    let v0_ant_pulse = max(max(cpm_wave_env * 0.85, v0_retx_pulse), max(gc_env * 0.75, consensus_glow));
    let v3_braking = smoothstep(5.20, 5.55, t) * (1.0 - smoothstep(6.25, 6.80, t));
    let blink = 0.25 + 0.75 * smoothstep(0.0, 0.25, sin(t * 12.56637));

    // Stalled Road Hazard (dark crimson chassis + pulsing amber blinkers)
    if (hz.x < 0.96 && hz.x > -0.96) {
        col = draw_vehicle(col, p, hz, 0.0, px, COL_HAZARD, vec3f(0.22, 0.055, 0.065), COL_AMBER, 0.0, 0.0, 1.0, blink);
    }
    // V4 (Lower flank Groupcast peer)
    col = draw_vehicle(col, p, v4, 0.0, px, mix(vec3f(0.32, 0.70, 0.95), COL_ACK, v4_ack), vec3f(0.09, 0.14, 0.24), mix(COL_VIOLET, COL_ACK, v4_ack), max(gc_env * 0.4, v4_ack), 0.0, 0.0, 0.0);
    // V3 (Upper-rear yielding Groupcast peer — bright brake lights when opening gap)
    col = draw_vehicle(col, p, v3, 0.0, px, mix(vec3f(0.38, 0.68, 0.98), COL_ACK, v3_ack), vec3f(0.10, 0.15, 0.26), mix(COL_VIOLET, COL_ACK, v3_ack), max(gc_env * 0.4, v3_ack), v3_braking, 0.0, 0.0);
    // V2 (Upper-front accelerating Groupcast peer)
    col = draw_vehicle(col, p, v2, 0.0, px, mix(vec3f(0.38, 0.78, 0.98), COL_ACK, v2_ack), vec3f(0.10, 0.16, 0.27), mix(COL_MAGENTA, COL_ACK, v2_ack), max(gc_env * 0.45, v2_ack), 0.0, 0.0, 0.0);
    // V1 (Unicast partner / follower)
    col = draw_vehicle(col, p, v1, ang1, px, mix(COL_CYAN, v1_harq_col, v1_harq_pulse), vec3f(0.09, 0.19, 0.30), v1_harq_col, max(v1_harq_pulse, act1_env * 0.4), 0.0, 0.0, 0.0);
    // V0 (Lead / Ego TX vehicle — hero luminance)
    col = draw_vehicle(col, p, v0, ang0, px, mix(COL_TEAL, COL_WHITE, 0.25), vec3f(0.12, 0.24, 0.35), v0_ant_col, v0_ant_pulse, 0.0, 0.0, 0.0);

    // 5. Top 4-Act Progress Indicator & Bottom NR Sidelink OFDM Resource Pool Strip
    col += draw_top_acts(p, t, px);
    col += draw_resource_grid(p, phase, t, px);

    // 6. Filmic soft tone-mapping (keeps neons vibrant without harsh white clipping)
    col = max(col, vec3f(0.0));
    col = vec3f(1.0) - exp(-col * 1.18);

    // 7. Safe Vignette (edge0 < edge1 strictly! Never reversed smoothstep!)
    let vig_d = distance(in.uv, vec2f(0.5));
    col *= 1.0 - 0.32 * smoothstep(0.45, 1.02, vig_d);

    return vec4f(col, 1.0);
}
