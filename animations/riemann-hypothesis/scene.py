from manim import *
import math
import numpy as np

# ---------------------------------------------------------------------------
# Global configuration & Classic Palette
# ---------------------------------------------------------------------------
config.background_color = "#1C1C1C"

BG = "#1C1C1C"
PRIMARY = "#58C4DD"      # BLUE  - primes, convergent zeta, critical-line spiral
SECONDARY = "#83C167"    # GREEN - zeta zeros on Re=1/2, matched fit, verified
ACCENT = "#FFFF00"       # YELLOW - critical line, Li(x), focus
ALERT = "#FC6255"        # RED   - error gap, pole s=1, off-line curves
PANEL_FILL = "#25272C"
SUBPANEL_FILL = "#1F2126"
MUTED = "#7A7E87"
DIVIDER_COLOR = "#40444E"


# ---------------------------------------------------------------------------
# Exact Mathematical Engine (Pure Python + NumPy, Zero External Dependencies)
# ---------------------------------------------------------------------------
def _build_borwein_weights(n: int = 40):
    d = [0] * (n + 1)
    s = 0
    for k in range(n + 1):
        if k < n:
            term = math.factorial(n + k - 1) * (4 ** k) // (math.factorial(n - k) * math.factorial(2 * k))
        else:
            term = math.factorial(2 * n - 1) * (4 ** n) // math.factorial(2 * n)
        s += term
        d[k] = n * s
    dn = d[n]
    w = np.array([((-1) ** k) * (d[k] - dn) / dn for k in range(n)], dtype=np.float64)
    ks = np.arange(1, n + 1, dtype=np.float64)
    return w, ks


W_BORWEIN, KS_BORWEIN = _build_borwein_weights(40)


def zeta(z: complex) -> complex:
    """Accurate analytic continuation of Riemann zeta(z) via Borwein's algorithm."""
    eta = -np.sum(W_BORWEIN * (KS_BORWEIN ** (-z)))
    return complex(eta / (1.0 - 2.0 ** (1.0 - z)))


GAMMAS = [
    14.134725, 21.022040, 25.010858, 30.424876, 32.935062,
    37.586178, 40.918719, 43.327073, 48.005151, 49.773832,
    52.970321, 56.446248, 59.347044, 60.831779, 65.112544,
    67.079811, 69.546402, 72.067158, 75.704691, 77.144840,
    79.337375, 82.910381, 84.735493, 87.425275, 88.809111,
    92.491899, 94.651344, 95.870634, 98.831194, 101.317851,
]


def primes_up_to(limit: int) -> list[int]:
    sieve = [True] * (limit + 1)
    sieve[0] = sieve[1] = False
    for p in range(2, int(limit ** 0.5) + 1):
        if sieve[p]:
            for m in range(p * p, limit + 1, p):
                sieve[m] = False
    return [i for i, ok in enumerate(sieve) if ok]


PRIMES_60 = primes_up_to(60)


def li_approx(x: float) -> float:
    """Offset logarithmic integral Li(x) = integral_2^x dt / ln(t)."""
    if x <= 2.0:
        return 0.0
    ts = np.linspace(2.0, x, 240)
    vals = 1.0 / np.log(ts)
    return float(np.trapezoid(vals, ts)) if hasattr(np, "trapezoid") else float(np.trapz(vals, ts))


def chebyshev_psi(x: float) -> float:
    total = 0.0
    for p in PRIMES_60:
        if p > x:
            break
        pk = p
        lnp = math.log(p)
        while pk <= x:
            total += lnp
            pk *= p
    return total


def psi_explicit(x: float, n_zeros: int, first_sigma: float = 0.5) -> float:
    val = x - math.log(2.0 * math.pi) - 0.5 * math.log(max(1e-6, 1.0 - 1.0 / (x * x)))
    lx = math.log(x)
    for idx, g in enumerate(GAMMAS[:n_zeros]):
        sig = first_sigma if idx == 0 else 0.5
        amp = 2.0 * (x ** sig) / math.sqrt(sig * sig + g * g)
        phase = g * lx - math.atan2(g, sig)
        val -= amp * math.cos(phase)
    return val


# ---------------------------------------------------------------------------
# Reusable Text-only UI Helpers (zero LaTeX dependencies)
# ---------------------------------------------------------------------------
def clamp_width(mobj: Mobject, max_w: float) -> Mobject:
    if mobj.width > max_w:
        mobj.scale_to_fit_width(max_w)
    return mobj


def make_pill(
    label: str,
    fill_color=PANEL_FILL,
    stroke_color=PRIMARY,
    text_color=WHITE,
    font_size=18,
    pad_x=0.22,
    pad_y=0.10,
    corner_radius=0.12,
    stroke_width=2.0,
    fill_opacity=0.95,
    weight=NORMAL,
    max_width=None,
) -> VGroup:
    txt = Text(label, font_size=font_size, color=text_color, weight=weight)
    if max_width is not None:
        clamp_width(txt, max_width - 2 * pad_x)
    bg = RoundedRectangle(
        width=txt.width + 2 * pad_x,
        height=txt.height + 2 * pad_y,
        corner_radius=corner_radius,
        fill_color=fill_color,
        fill_opacity=fill_opacity,
        stroke_color=stroke_color,
        stroke_width=stroke_width,
    )
    txt.move_to(bg.get_center())
    return VGroup(bg, txt)


def make_header(act_label: str, title_str: str) -> VGroup:
    tag = make_pill(
        act_label,
        fill_color=PRIMARY,
        stroke_color=PRIMARY,
        text_color=BLACK,
        font_size=16,
        pad_x=0.18,
        pad_y=0.08,
        corner_radius=0.09,
        stroke_width=0,
        weight=BOLD,
    )
    tag.move_to(np.array([-6.45 + tag.width / 2, 3.36, 0.0]))
    title = Text(title_str, font_size=29, color=WHITE, weight=BOLD)
    clamp_width(title, 6.45 - (tag.get_right()[0] + 0.28))
    title.next_to(tag, RIGHT, buff=0.28)
    title.set_y(3.36)
    divider = Line(
        np.array([-6.45, 2.95, 0.0]),
        np.array([6.45, 2.95, 0.0]),
        color=DIVIDER_COLOR,
        stroke_width=1.8,
    )
    return VGroup(tag, title, divider)


def make_caption(text_str: str, color=GREY_A, font_size=21) -> Text:
    cap = Text(text_str, font_size=font_size, color=color)
    clamp_width(cap, 12.6)
    cap.move_to(np.array([0.0, -3.32, 0.0]))
    return cap


def make_bullet_list(lines: list[str], font_size=18, color=GREY_A, buff=0.22, max_width=None) -> VGroup:
    items = VGroup()
    for line in lines:
        t = Text(line, font_size=font_size, color=color)
        if max_width is not None:
            clamp_width(t, max_width)
        items.add(t)
    items.arrange(DOWN, aligned_edge=LEFT, buff=buff)
    return items


def make_clean_axes(
    x_range,
    y_range,
    x_length,
    y_length,
    center=ORIGIN,
    x_ticks=(),
    y_ticks=(),
    tick_font_size=14,
    x_label="",
    y_label="",
    label_font_size=16,
    axis_color=GREY_B,
):
    axes = Axes(
        x_range=x_range,
        y_range=y_range,
        x_length=x_length,
        y_length=y_length,
        tips=True,
        axis_config={
            "include_numbers": False,
            "include_ticks": False,
            "color": axis_color,
            "stroke_width": 2.0,
            "tip_length": 0.16,
            "tip_width": 0.12,
        },
    ).move_to(center)

    extras = VGroup()
    x_axis_y = axes.c2p(0, 0)[1]
    if not (y_range[0] <= 0 <= y_range[1]):
        x_axis_y = axes.c2p(x_range[0], y_range[0])[1]

    y_axis_x = axes.c2p(0, 0)[0]
    if not (x_range[0] <= 0 <= x_range[1]):
        y_axis_x = axes.c2p(x_range[0], y_range[0])[0]

    for val, lbl_str in x_ticks:
        pt = np.array([axes.c2p(val, 0)[0], x_axis_y, 0.0])
        tick = Line(pt + UP * 0.06, pt + DOWN * 0.06, color=axis_color, stroke_width=1.6)
        lbl = Text(lbl_str, font_size=tick_font_size, color=GREY_B).next_to(tick, DOWN, buff=0.11)
        extras.add(tick, lbl)

    for val, lbl_str in y_ticks:
        pt = np.array([y_axis_x, axes.c2p(0, val)[1], 0.0])
        tick = Line(pt + LEFT * 0.06, pt + RIGHT * 0.06, color=axis_color, stroke_width=1.6)
        lbl = Text(lbl_str, font_size=tick_font_size, color=GREY_B).next_to(tick, LEFT, buff=0.07)
        extras.add(tick, lbl)

    if x_label:
        xl = Text(x_label, font_size=label_font_size, color=GREY_A, weight=BOLD)
        xl.next_to(axes.x_axis.get_end(), RIGHT, buff=0.10)
        extras.add(xl)

    if y_label:
        yl = Text(y_label, font_size=label_font_size, color=GREY_A, weight=BOLD)
        yl.next_to(axes.y_axis.get_end(), UP, buff=0.08)
        extras.add(yl)

    return axes, extras


# ---------------------------------------------------------------------------
# Main Scene (5 chaptered Acts)
# ---------------------------------------------------------------------------
class RiemannHypothesis(Scene):
    def construct(self):
        self.act1_primes_and_statement()
        self.act2_complex_plane_map()
        self.act3_critical_line_spiral()
        self.act4_music_of_the_primes()
        self.act5_status_and_recap()

    def clear_all(self, run_time=0.55):
        if self.mobjects:
            self.play(*[FadeOut(m) for m in self.mobjects], run_time=run_time)

    # -----------------------------------------------------------------------
    # ACT 1: Title Card, Prime Counting Hook (pi(x) vs Li(x)), Formal Statement
    # -----------------------------------------------------------------------
    def act1_primes_and_statement(self):
        self.next_section("Act 1 - Primes and Statement")

        # Beat 1: Title card
        title = Text("The Riemann Hypothesis", font_size=48, color=WHITE, weight=BOLD)
        clamp_width(title, 12.2)
        title.move_to(np.array([0.0, 0.62, 0.0]))
        bar = Rectangle(width=6.8, height=0.07, fill_color=ACCENT, fill_opacity=1.0, stroke_width=0).move_to(
            np.array([0.0, 0.06, 0.0])
        )
        subtitle = Text("Prime Numbers, the Zeta Function, and the Critical Line", font_size=23, color=PRIMARY)
        clamp_width(subtitle, 12.0)
        subtitle.move_to(np.array([0.0, -0.46, 0.0]))

        self.play(Write(title), run_time=1.3)
        self.play(GrowFromCenter(bar), FadeIn(subtitle, shift=UP * 0.2), run_time=0.9)
        self.wait(1.4)
        self.play(FadeOut(title), FadeOut(bar), FadeOut(subtitle), run_time=0.55)

        # Beat 2: Prime counting hook pi(x) vs Li(x)
        header = make_header("ACT 1", "The Mystery of the Prime Numbers")
        axes, extras = make_clean_axes(
            x_range=[0, 50, 10],
            y_range=[0, 18, 5],
            x_length=8.2,
            y_length=4.55,
            center=np.array([-1.65, -0.10, 0.0]),
            x_ticks=[(10, "10"), (20, "20"), (30, "30"), (40, "40"), (50, "50")],
            y_ticks=[(5, "5"), (10, "10"), (15, "15")],
            x_label="x",
            y_label="Count",
        )

        # Exact prime staircase pi(x)
        pts = [axes.c2p(0, 0)]
        count = 0
        for p in PRIMES_60:
            if p > 50:
                break
            pts.append(axes.c2p(p, count))
            count += 1
            pts.append(axes.c2p(p, count))
        pts.append(axes.c2p(50, count))
        pi_curve = VMobject(color=PRIMARY, stroke_width=3.2).set_points_as_corners(pts)

        # Smooth Li(x) curve
        xs = np.linspace(2.0, 50.0, 120)
        li_pts = [axes.c2p(float(x), li_approx(float(x))) for x in xs]
        li_raw = VMobject(color=ACCENT, stroke_width=2.8).set_points_smoothly(li_pts)
        li_curve = DashedVMobject(li_raw, num_dashes=36)

        # Error indicator at x = 43 (where pi(43)=14 and Li(43)≈13.59? Let's use x=40 where pi(40)=12, Li(40)≈12.57 -> clearly visible gap; x=49: pi=15, Li≈15.26; x=28: pi=9, Li≈10.22!)
        err_x = 28.0
        err_pi = 9.0
        err_li = li_approx(err_x)
        err_seg = Line(axes.c2p(err_x, err_pi), axes.c2p(err_x, err_li), color=ALERT, stroke_width=4.5)
        err_dot_top = Dot(axes.c2p(err_x, err_li), radius=0.06, color=ACCENT)
        err_dot_bot = Dot(axes.c2p(err_x, err_pi), radius=0.06, color=PRIMARY)

        # Right-side legend pills
        leg_x = 4.68
        leg1 = make_pill(
            "π(x): exact primes",
            fill_color="#183038",
            stroke_color=PRIMARY,
            text_color=PRIMARY,
            font_size=18,
            pad_x=0.22,
            pad_y=0.12,
            weight=BOLD,
            max_width=3.45,
        ).move_to(np.array([leg_x, 1.05, 0.0]))
        leg2 = make_pill(
            "Li(x): smooth estimate",
            fill_color="#2D2B18",
            stroke_color=ACCENT,
            text_color=ACCENT,
            font_size=18,
            pad_x=0.22,
            pad_y=0.12,
            weight=BOLD,
            max_width=3.45,
        ).move_to(np.array([leg_x, 0.15, 0.0]))
        leg3 = make_pill(
            "Error: π(x) - Li(x)",
            fill_color="#3A1F1F",
            stroke_color=ALERT,
            text_color=ALERT,
            font_size=18,
            pad_x=0.22,
            pad_y=0.12,
            weight=BOLD,
            max_width=3.45,
        ).move_to(np.array([leg_x, -0.75, 0.0]))

        note_txt = Text("How small is this error\nas x → ∞?", font_size=17, color=GREY_A, line_spacing=1.2)
        clamp_width(note_txt, 3.25)
        note_txt.move_to(np.array([leg_x, -1.62, 0.0]))

        cap1 = make_caption("Primes jump unpredictably, yet π(x) closely tracks the smooth curve Li(x).")
        self.play(FadeIn(header), Create(axes), FadeIn(extras), Write(cap1), run_time=1.0)
        self.play(Create(pi_curve), FadeIn(leg1, shift=LEFT * 0.15), run_time=1.8)
        self.play(Create(li_curve), FadeIn(leg2, shift=LEFT * 0.15), run_time=1.4)
        self.play(
            Create(err_seg),
            FadeIn(err_dot_top),
            FadeIn(err_dot_bot),
            FadeIn(leg3, shift=LEFT * 0.15),
            FadeIn(note_txt),
            run_time=1.0,
        )
        self.play(Indicate(err_seg, color=ACCENT, scale_factor=1.35), run_time=0.7)
        self.wait(1.0)

        # Beat 3: Formal Statement Card
        plot_group = VGroup(axes, extras, pi_curve, li_curve, err_seg, err_dot_top, err_dot_bot, leg1, leg2, leg3, note_txt)
        self.play(FadeOut(plot_group), run_time=0.55)

        card = RoundedRectangle(
            width=12.0,
            height=4.35,
            corner_radius=0.20,
            fill_color=PANEL_FILL,
            fill_opacity=1.0,
            stroke_color=ACCENT,
            stroke_width=2.6,
        ).move_to(np.array([0.0, -0.02, 0.0]))
        card_title = Text("The Riemann Hypothesis  (Bernhard Riemann, 1859)", font_size=28, color=ACCENT, weight=BOLD)
        clamp_width(card_title, 11.0)
        card_title.move_to(np.array([0.0, 1.48, 0.0]))
        card_div = Line(np.array([-5.35, 1.04, 0.0]), np.array([5.35, 1.04, 0.0]), color=DIVIDER_COLOR, stroke_width=1.6)

        def make_stmt_row(num_str, pill_color, text_str, text_color=WHITE, highlight=False):
            tag = make_pill(num_str, fill_color=pill_color, stroke_color=pill_color, text_color=BLACK, font_size=18, pad_x=0.15, pad_y=0.06, weight=BOLD)
            t = Text(text_str, font_size=21, color=text_color, weight=BOLD if highlight else NORMAL)
            clamp_width(t, 10.0)
            row = VGroup(tag, t).arrange(RIGHT, buff=0.30)
            if highlight:
                hl = RoundedRectangle(
                    width=11.0,
                    height=0.82,
                    corner_radius=0.12,
                    fill_color="#2D2B18",
                    fill_opacity=0.95,
                    stroke_color=ACCENT,
                    stroke_width=1.8,
                ).move_to(row.get_center())
                row.move_to(hl.get_center())
                return VGroup(hl, row)
            return row

        r1 = make_stmt_row("1", PRIMARY, "Zeta Function:   ζ(s) = 1 + 1/2^s + 1/3^s + 1/4^s + ...    (Re(s) > 1)")
        r2 = make_stmt_row("2", SECONDARY, "Euler Product:   ζ(s) = Π_p  1 / (1 - p^(-s))    (encodes every prime p)")
        r3 = make_stmt_row("3", ACCENT, "Hypothesis:   Every non-trivial zero of ζ(s) lies on Re(s) = 1/2.", text_color=ACCENT, highlight=True)

        rows = VGroup(r1, r2, r3).arrange(DOWN, aligned_edge=LEFT, buff=0.42).move_to(np.array([0.0, -0.45, 0.0]))
        cap2 = make_caption("Riemann linked the error π(x) - Li(x) directly to the zeros of ζ(s) in the complex plane.")

        self.play(FadeIn(card), Write(card_title), Create(card_div), ReplacementTransform(cap1, cap2), run_time=1.0)
        self.play(LaggedStart(FadeIn(r1, shift=RIGHT * 0.2), FadeIn(r2, shift=RIGHT * 0.2), FadeIn(r3, shift=RIGHT * 0.2), lag_ratio=0.38), run_time=1.8)
        self.wait(2.4)
        self.clear_all()

    # -----------------------------------------------------------------------
    # ACT 2: Complex s-Plane Map (Analytic Continuation, Pole, Trivial Zeros, Critical Line)
    # -----------------------------------------------------------------------
    def act2_complex_plane_map(self):
        self.next_section("Act 2 - Complex s-Plane")

        header = make_header("ACT 2", "Mapping ζ(s) onto the Complex Plane")

        axes, extras = make_clean_axes(
            x_range=[-6.8, 3.6, 1],
            y_range=[-4.0, 26.0, 5],
            x_length=7.55,
            y_length=4.70,
            center=np.array([-2.10, -0.10, 0.0]),
            x_ticks=[(-6, "-6"), (-4, "-4"), (-2, "-2"), (1, "1"), (2, "2"), (3, "3")],
            y_ticks=[(10, "10i"), (20, "20i")],
            tick_font_size=13,
            x_label="Re(s)",
            y_label="Im(s)",
            label_font_size=15,
        )

        # Right-side 4 stacked feature cards
        panel_cx = 4.35
        card_w, card_h = 4.10, 1.00

        def make_feature_card(y_pos, title_str, body_str, title_color):
            box = RoundedRectangle(
                width=card_w,
                height=card_h,
                corner_radius=0.12,
                fill_color=PANEL_FILL,
                fill_opacity=1.0,
                stroke_color=DIVIDER_COLOR,
                stroke_width=1.8,
            ).move_to(np.array([panel_cx, y_pos, 0.0]))
            t1 = Text(title_str, font_size=16, color=title_color, weight=BOLD)
            clamp_width(t1, card_w - 0.34)
            t2 = Text(body_str, font_size=14, color=GREY_A)
            clamp_width(t2, card_w - 0.34)
            content = VGroup(t1, t2).arrange(DOWN, aligned_edge=LEFT, buff=0.10).move_to(box.get_center())
            return VGroup(box, content)

        c1 = make_feature_card(1.70, "1. Convergent: Re(s) > 1", "Series sums cleanly; pole at s = 1", PRIMARY)
        c2 = make_feature_card(0.55, "2. Analytic Continuation", "Unique smooth extension to all s ≠ 1", WHITE)
        c3 = make_feature_card(-0.60, "3. Trivial Zeros", "Even negative integers: -2, -4, -6...", MUTED)
        c4 = make_feature_card(-1.75, "4. Critical Line: Re(s) = 1/2", "All known non-trivial zeros lie here", SECONDARY)
        all_cards = VGroup(c1, c2, c3, c4)
        all_cards.set_opacity(0.28)

        cap1 = make_caption("The complex s-plane organizes every domain and zero of ζ(s).")
        self.play(FadeIn(header), Create(axes), FadeIn(extras), FadeIn(all_cards), Write(cap1), run_time=1.2)

        # Feature 1: Re(s) > 1 shaded blue region + zeta(2) + pole at s=1
        conv_bl = axes.c2p(1.0, -4.0)
        conv_tr = axes.c2p(3.55, 25.5)
        conv_rect = Rectangle(
            width=conv_tr[0] - conv_bl[0],
            height=conv_tr[1] - conv_bl[1],
            fill_color=PRIMARY,
            fill_opacity=0.22,
            stroke_width=0,
        ).move_to((conv_bl + conv_tr) / 2)
        re1_line = DashedLine(axes.c2p(1.0, -4.0), axes.c2p(1.0, 25.5), color=PRIMARY, dash_length=0.16, stroke_width=2.0)

        dot_2 = Dot(axes.c2p(2.0, 0.0), radius=0.08, color=PRIMARY)
        lbl_2 = make_pill("ζ(2) = π²/6 ≈ 1.645", fill_color="#183038", stroke_color=PRIMARY, text_color=PRIMARY, font_size=12, pad_x=0.10, pad_y=0.05)
        lbl_2.move_to(axes.c2p(2.05, 6.2))
        arr_2 = Line(lbl_2.get_bottom(), dot_2.get_top() + UP * 0.04, color=PRIMARY, stroke_width=1.5)

        pole_pt = axes.c2p(1.0, 0.0)
        pole_x = VGroup(
            Line(pole_pt + UL * 0.12, pole_pt + DR * 0.12, color=ALERT, stroke_width=3.6),
            Line(pole_pt + UR * 0.12, pole_pt + DL * 0.12, color=ALERT, stroke_width=3.6),
        )
        pole_lbl = Text("Pole", font_size=13, color=ALERT, weight=BOLD).next_to(pole_pt, UP, buff=0.16)

        cap2 = make_caption("For Re(s) > 1, the series converges — except at the simple pole s = 1.")
        self.play(
            FadeIn(conv_rect),
            Create(re1_line),
            GrowFromCenter(dot_2),
            FadeIn(lbl_2),
            Create(arr_2),
            Create(pole_x),
            FadeIn(pole_lbl),
            c1.animate.set_opacity(1.0),
            c1[0].animate.set_stroke(PRIMARY, 2.4),
            ReplacementTransform(cap1, cap2),
            run_time=1.4,
        )
        self.wait(1.0)

        # Feature 2: Analytic continuation sweep leftward
        ac_bl = axes.c2p(-6.75, -4.0)
        ac_tr = axes.c2p(1.0, 25.5)
        ac_rect = Rectangle(
            width=ac_tr[0] - ac_bl[0],
            height=ac_tr[1] - ac_bl[1],
            fill_color=WHITE,
            fill_opacity=0.07,
            stroke_width=0,
        ).move_to((ac_bl + ac_tr) / 2)
        cap3 = make_caption("Analytic continuation extends ζ(s) uniquely across the whole plane (except s = 1).")
        self.play(
            GrowFromEdge(ac_rect, RIGHT),
            c2.animate.set_opacity(1.0),
            c2[0].animate.set_stroke(WHITE, 2.2),
            ReplacementTransform(cap2, cap3),
            run_time=1.3,
        )
        self.wait(0.8)

        # Feature 3: Trivial zeros at -2, -4, -6
        t_dots = VGroup(*[Dot(axes.c2p(xv, 0.0), radius=0.085, color=MUTED, stroke_color=WHITE, stroke_width=1.2) for xv in (-2, -4, -6)])
        t_lbl = Text("Trivial zeros", font_size=14, color=GREY_B).next_to(axes.c2p(-4.0, 0.0), UP, buff=0.22)
        cap4 = make_caption("Negative even integers (-2, -4, -6, ...) are the predictable 'trivial' zeros.")
        self.play(
            LaggedStart(*[GrowFromCenter(d) for d in t_dots], lag_ratio=0.2),
            FadeIn(t_lbl),
            c3.animate.set_opacity(1.0),
            c3[0].animate.set_stroke(MUTED, 2.2),
            ReplacementTransform(cap3, cap4),
            run_time=1.2,
        )
        self.wait(0.8)

        # Feature 4: Critical strip (0 < Re(s) < 1) & Critical line (Re(s) = 1/2)
        cs_bl = axes.c2p(0.0, -4.0)
        cs_tr = axes.c2p(1.0, 25.5)
        cs_rect = Rectangle(
            width=cs_tr[0] - cs_bl[0],
            height=cs_tr[1] - cs_bl[1],
            fill_color=SECONDARY,
            fill_opacity=0.20,
            stroke_width=0,
        ).move_to((cs_bl + cs_tr) / 2)
        crit_line = Line(axes.c2p(0.5, -4.0), axes.c2p(0.5, 25.5), color=ACCENT, stroke_width=3.6)
        crit_tag = make_pill(
            "Re(s) = 1/2",
            fill_color="#2D2B18",
            stroke_color=ACCENT,
            text_color=ACCENT,
            font_size=13,
            pad_x=0.10,
            pad_y=0.05,
            weight=BOLD,
        ).move_to(axes.c2p(-1.55, 23.0))
        crit_ptr = Line(crit_tag.get_right(), axes.c2p(0.45, 23.0), color=ACCENT, stroke_width=1.6)

        z1_pt = axes.c2p(0.5, 14.1347)
        z2_pt = axes.c2p(0.5, 21.0220)
        z1_dot = Dot(z1_pt, radius=0.095, color=SECONDARY, stroke_color=WHITE, stroke_width=1.2)
        z2_dot = Dot(z2_pt, radius=0.095, color=SECONDARY, stroke_color=WHITE, stroke_width=1.2)
        z1_lbl = Text("1/2 + 14.13i", font_size=13, color=SECONDARY, weight=BOLD).move_to(axes.c2p(-2.25, 14.1347))
        z2_lbl = Text("1/2 + 21.02i", font_size=13, color=SECONDARY, weight=BOLD).move_to(axes.c2p(-2.25, 21.0220))
        z1_ptr = Line(z1_lbl.get_right() + RIGHT * 0.06, z1_dot.get_left() + LEFT * 0.06, color=SECONDARY, stroke_width=1.4)
        z2_ptr = Line(z2_lbl.get_right() + RIGHT * 0.06, z2_dot.get_left() + LEFT * 0.06, color=SECONDARY, stroke_width=1.4)

        cap5 = make_caption("Every known non-trivial zero sits inside the strip right on the line Re(s) = 1/2.")
        self.play(
            FadeIn(cs_rect),
            Create(crit_line),
            FadeIn(crit_tag),
            Create(crit_ptr),
            c4.animate.set_opacity(1.0),
            c4[0].animate.set_stroke(SECONDARY, 2.6),
            ReplacementTransform(cap4, cap5),
            run_time=1.2,
        )
        self.play(GrowFromCenter(z1_dot), FadeIn(z1_lbl), Create(z1_ptr), Flash(z1_pt, color=SECONDARY, line_length=0.22), run_time=0.8)
        self.play(GrowFromCenter(z2_dot), FadeIn(z2_lbl), Create(z2_ptr), Flash(z2_pt, color=SECONDARY, line_length=0.22), run_time=0.8)
        self.play(Circumscribe(c4[0], color=SECONDARY, time_width=0.6), run_time=0.8)
        self.wait(1.8)
        self.clear_all()

    # -----------------------------------------------------------------------
    # ACT 3: Live Critical Line Spiral w = zeta(1/2 + i*t) vs Off-Line Re=0.75
    # -----------------------------------------------------------------------
    def act3_critical_line_spiral(self):
        self.next_section("Act 3 - Spiraling Through Zero")

        header = make_header("ACT 3", "Walking the Critical Line: ζ(1/2 + i·t)")

        left_panel = RoundedRectangle(
            width=6.05, height=5.20, corner_radius=0.18,
            fill_color=PANEL_FILL, fill_opacity=1.0, stroke_color=PRIMARY, stroke_width=2.4,
        ).move_to(np.array([-3.25, -0.02, 0.0]))

        right_panel = RoundedRectangle(
            width=6.05, height=5.20, corner_radius=0.18,
            fill_color=PANEL_FILL, fill_opacity=1.0, stroke_color=SECONDARY, stroke_width=2.4,
        ).move_to(np.array([3.25, -0.02, 0.0]))

        l_title = Text("Input: s-Plane (Critical Strip)", font_size=20, color=PRIMARY, weight=BOLD).move_to(np.array([-3.25, 2.22, 0.0]))
        r_title = Text("Output: w = ζ(s) Plane", font_size=20, color=SECONDARY, weight=BOLD).move_to(np.array([3.25, 2.22, 0.0]))

        # Left axes: Re(s) in [-0.30, 1.30], Im(s) in [0, 34]
        l_axes, l_extras = make_clean_axes(
            x_range=[-0.30, 1.30, 0.5],
            y_range=[0.0, 34.0, 10.0],
            x_length=4.55,
            y_length=3.75,
            center=np.array([-3.15, -0.18, 0.0]),
            x_ticks=[(0.5, "1/2"), (1.0, "1")],
            y_ticks=[(10, "10i"), (20, "20i"), (30, "30i")],
            tick_font_size=13,
            x_label="Re",
            y_label="Im",
            label_font_size=14,
        )
        cs_bl = l_axes.c2p(0.0, 0.0)
        cs_tr = l_axes.c2p(1.0, 33.0)
        cs_strip = Rectangle(
            width=cs_tr[0] - cs_bl[0],
            height=cs_tr[1] - cs_bl[1],
            fill_color=SECONDARY,
            fill_opacity=0.14,
            stroke_width=0,
        ).move_to((cs_bl + cs_tr) / 2)
        crit_line = Line(l_axes.c2p(0.5, 0.0), l_axes.c2p(0.5, 33.0), color=ACCENT, stroke_width=3.0)

        # Right axes: Re(w) in [-2.6, 3.8], Im(w) in [-3.1, 3.1]
        r_axes, r_extras = make_clean_axes(
            x_range=[-2.6, 3.8, 1.0],
            y_range=[-3.1, 3.1, 1.0],
            x_length=4.90,
            y_length=3.95,
            center=np.array([3.25, -0.18, 0.0]),
            x_ticks=[(-2, "-2"), (2, "2")],
            y_ticks=[(-2, "-2i"), (2, "2i")],
            tick_font_size=13,
            x_label="Re",
            y_label="Im",
            label_font_size=14,
        )
        origin_pt = r_axes.c2p(0.0, 0.0)
        origin_ring = Circle(radius=0.18, color=SECONDARY, stroke_width=2.6).move_to(origin_pt)
        origin_dot = Dot(origin_pt, radius=0.055, color=SECONDARY)
        origin_lbl = Text("0", font_size=14, color=SECONDARY, weight=BOLD).move_to(origin_pt + DL * 0.24)

        cap1 = make_caption("As s moves up Re(s) = 1/2, watch ζ(s) trace a spiral in the output plane.")
        self.play(
            FadeIn(header),
            Create(left_panel), Create(right_panel),
            Write(l_title), Write(r_title),
            Create(l_axes), FadeIn(l_extras), FadeIn(cs_strip), Create(crit_line),
            Create(r_axes), FadeIn(r_extras), Create(origin_ring), FadeIn(origin_dot), FadeIn(origin_lbl),
            Write(cap1),
            run_time=1.4,
        )

        # Precompute exact Borwein spiral segments on Re(s) = 0.5
        def build_zeta_curve(sigma: float, t0: float, t1: float, n_pts: int, color, stroke_width=2.8):
            ts = np.linspace(t0, t1, n_pts)
            pts = []
            for t in ts:
                w = zeta(complex(sigma, float(t)))
                rx = float(np.clip(w.real, -2.55, 3.75))
                iy = float(np.clip(w.imag, -3.00, 3.00))
                pts.append(r_axes.c2p(rx, iy))
            return VMobject(color=color, stroke_width=stroke_width).set_points_smoothly(pts)

        stops = [0.0, 14.134725, 21.022040, 25.010858, 30.424876, 32.0]
        segs = [
            build_zeta_curve(0.5, stops[i], stops[i + 1], 110 if i == 0 else 80, PRIMARY, stroke_width=2.7)
            for i in range(len(stops) - 1)
        ]

        # Live tracker dot + fixed-width readout pill (100% LaTeX-free!)
        t_tracker = ValueTracker(0.0)
        walker_dot = always_redraw(lambda: Dot(l_axes.c2p(0.5, t_tracker.get_value()), radius=0.09, color=ACCENT, stroke_color=WHITE, stroke_width=1.4))
        t_bg = RoundedRectangle(
            width=1.42, height=0.40, corner_radius=0.09,
            fill_color="#2D2B18", fill_opacity=0.95, stroke_color=ACCENT, stroke_width=1.6,
        ).move_to(np.array([-1.08, 1.72, 0.0]))
        t_txt = always_redraw(
            lambda: Text(f"t = {t_tracker.get_value():5.2f}", font_size=15, color=ACCENT, weight=BOLD).move_to(t_bg.get_center())
        )
        self.add(walker_dot, t_bg, t_txt)

        # Beat 1: t from 0 -> 14.134725 (First zero!)
        zero_markers = VGroup()
        self.play(
            t_tracker.animate.set_value(stops[1]),
            Create(segs[0]),
            run_time=3.2,
            rate_func=linear,
        )
        z_dot0 = Dot(l_axes.c2p(0.5, stops[1]), radius=0.085, color=SECONDARY, stroke_color=WHITE, stroke_width=1.2)
        z_lbl0 = Text("14.13i", font_size=13, color=SECONDARY, weight=BOLD).next_to(z_dot0, LEFT, buff=0.14)
        zero_markers.add(z_dot0, z_lbl0)
        cap2 = make_caption("At t ≈ 14.13, the spiral passes directly through 0 — the first non-trivial zero!")
        self.play(
            Flash(origin_pt, color=SECONDARY, line_length=0.28),
            GrowFromCenter(z_dot0), FadeIn(z_lbl0),
            ReplacementTransform(cap1, cap2),
            run_time=0.9,
        )
        self.wait(0.6)

        # Beat 2: Continue through 21.02i, 25.01i, 30.42i, then 32.0
        zero_labels = ["21.02i", "25.01i", "30.42i"]
        cap3 = make_caption("Each time the spiral hits the origin (0), we discover another non-trivial zero.")
        self.play(ReplacementTransform(cap2, cap3), run_time=0.45)

        for i in range(1, 4):
            self.play(
                t_tracker.animate.set_value(stops[i + 1]),
                Create(segs[i]),
                run_time=1.9,
                rate_func=linear,
            )
            zd = Dot(l_axes.c2p(0.5, stops[i + 1]), radius=0.085, color=SECONDARY, stroke_color=WHITE, stroke_width=1.2)
            zl = Text(zero_labels[i - 1], font_size=13, color=SECONDARY, weight=BOLD).next_to(zd, LEFT, buff=0.14)
            zero_markers.add(zd, zl)
            self.play(
                Flash(origin_pt, color=SECONDARY, line_length=0.24),
                GrowFromCenter(zd), FadeIn(zl),
                run_time=0.6,
            )

        self.play(t_tracker.animate.set_value(stops[5]), Create(segs[4]), run_time=0.8, rate_func=linear)
        self.wait(0.6)

        # Beat 3: Contrast with off-line Re(s) = 0.75 (visibly misses 0!)
        all_crit_segs = VGroup(*segs)
        walker_dot.clear_updaters()
        t_txt.clear_updaters()
        self.play(
            FadeOut(walker_dot), FadeOut(t_bg), FadeOut(t_txt),
            all_crit_segs.animate.set_stroke(opacity=0.24),
            run_time=0.55,
        )

        off_line = DashedLine(l_axes.c2p(0.75, 0.0), l_axes.c2p(0.75, 33.0), color=ALERT, dash_length=0.14, stroke_width=2.6)
        off_lbl = Text("0.75", font_size=13, color=ALERT, weight=BOLD).next_to(l_axes.c2p(0.75, 33.0), UP, buff=0.06)
        off_curve = build_zeta_curve(0.75, 4.0, 31.5, 220, ALERT, stroke_width=2.8)
        miss_pill = make_pill(
            "Re(s) = 0.75 misses 0!",
            fill_color="#3A1F1F",
            stroke_color=ALERT,
            text_color=ALERT,
            font_size=14,
            pad_x=0.14,
            pad_y=0.06,
            weight=BOLD,
        ).move_to(np.array([4.62, 1.72, 0.0]))

        cap4 = make_caption("Step off the critical line (Re(s) = 0.75) and the curve twists around 0 without hitting it.")
        self.play(Create(off_line), FadeIn(off_lbl), ReplacementTransform(cap3, cap4), run_time=0.8)
        self.play(Create(off_curve), run_time=2.4, rate_func=linear)
        self.play(FadeIn(miss_pill, shift=DOWN * 0.1), Circumscribe(miss_pill, color=ALERT, time_width=0.6), run_time=0.9)
        self.wait(1.8)
        self.clear_all()

    # -----------------------------------------------------------------------
    # ACT 4: Music of the Primes — Riemann's Explicit Formula for psi(x)
    # -----------------------------------------------------------------------
    def act4_music_of_the_primes(self):
        self.next_section("Act 4 - Music of the Primes")

        header = make_header("ACT 4", "The Music of the Primes: Explicit Formula")

        axes, extras = make_clean_axes(
            x_range=[2, 32, 5],
            y_range=[0, 34, 10],
            x_length=7.85,
            y_length=4.55,
            center=np.array([-1.85, -0.10, 0.0]),
            x_ticks=[(5, "5"), (10, "10"), (15, "15"), (20, "20"), (25, "25"), (30, "30")],
            y_ticks=[(10, "10"), (20, "20"), (30, "30")],
            x_label="x",
            y_label="ψ(x)",
        )

        # True Chebyshev psi(x) staircase (prime powers)
        xs_stair = np.linspace(2.0, 32.0, 600)
        stair_pts = [axes.c2p(float(x), chebyshev_psi(float(x))) for x in xs_stair]
        psi_stair = VMobject(color=WHITE, stroke_width=2.6).set_points_as_corners(stair_pts)

        # Baseline y = x
        base_line = DashedLine(axes.c2p(2.0, 2.0), axes.c2p(32.0, 32.0), color=GREY_B, dash_length=0.18, stroke_width=2.0)

        # Right-side cards
        panel_cx = 4.46
        f_box = RoundedRectangle(
            width=3.92, height=1.28, corner_radius=0.14,
            fill_color=PANEL_FILL, fill_opacity=1.0, stroke_color=ACCENT, stroke_width=2.2,
        ).move_to(np.array([panel_cx, 1.50, 0.0]))
        f_title = Text("ψ(x) = x - Σ (x^ρ / ρ)", font_size=19, color=ACCENT, weight=BOLD)
        f_sub = Text("Each zero adds a wave", font_size=15, color=GREY_A)
        VGroup(f_title, f_sub).arrange(DOWN, buff=0.14).move_to(f_box.get_center())

        counter_pill = make_pill(
            "0 zeros: line y = x",
            fill_color=SUBPANEL_FILL,
            stroke_color=GREY_B,
            text_color=WHITE,
            font_size=16,
            pad_x=0.20,
            pad_y=0.11,
            weight=BOLD,
            max_width=3.85,
        ).move_to(np.array([panel_cx, 0.30, 0.0]))

        amp_box = RoundedRectangle(
            width=3.92, height=1.75, corner_radius=0.14,
            fill_color=PANEL_FILL, fill_opacity=1.0, stroke_color=SECONDARY, stroke_width=2.0,
        ).move_to(np.array([panel_cx, -1.18, 0.0]))
        amp_head = Text("Wave size ~ x^(Re ρ)", font_size=16, color=WHITE, weight=BOLD)
        amp_ok = Text("Re(ρ) = 1/2  →  O(√x · ln x)", font_size=14, color=SECONDARY, weight=BOLD)
        amp_bad = Text("Re(ρ) = 0.9  →  wild swings!", font_size=14, color=ALERT, weight=BOLD)
        clamp_width(amp_ok, 3.55)
        clamp_width(amp_bad, 3.55)
        VGroup(amp_head, amp_ok, amp_bad).arrange(DOWN, aligned_edge=LEFT, buff=0.18).move_to(amp_box.get_center())

        cap1 = make_caption("Chebyshev's ψ(x) jumps at every prime power; Riemann builds it out of zeta-zero waves.")
        self.play(
            FadeIn(header), Create(axes), FadeIn(extras),
            Create(psi_stair), Create(base_line),
            FadeIn(f_box), FadeIn(f_title), FadeIn(f_sub),
            FadeIn(counter_pill), FadeIn(amp_box), FadeIn(amp_head), FadeIn(amp_ok), FadeIn(amp_bad),
            Write(cap1),
            run_time=1.5,
        )
        self.wait(0.8)

        # Helper to build explicit formula curve
        xs_eval = np.linspace(2.05, 31.9, 280)

        def make_explicit_curve(n_zeros: int, color, stroke_width=2.8, first_sigma=0.5):
            pts = []
            for x in xs_eval:
                y = float(np.clip(psi_explicit(float(x), n_zeros, first_sigma=first_sigma), 0.0, 33.8))
                pts.append(axes.c2p(float(x), y))
            return VMobject(color=color, stroke_width=stroke_width).set_points_smoothly(pts)

        # Beat 2: 0 -> 3 -> 10 -> 30 zeros
        wave_curve = Line(axes.c2p(2.05, 2.05), axes.c2p(31.9, 31.9), color=PRIMARY, stroke_width=2.8)
        self.add(wave_curve)

        for n_z, label, col, cap_text, rt in [
            (3, "3 zeros: coarse waves", PRIMARY, "Adding the first 3 zeros bends the straight line toward the prime steps.", 1.5),
            (10, "10 zeros: sharper steps", PRIMARY, "With 10 zeros, harmonics sharpen around individual prime powers.", 1.5),
            (30, "30 zeros: locks on primes!", SECONDARY, "With 30 zeros, the smooth wave hugs every prime jump like a symphony.", 1.7),
        ]:
            new_curve = make_explicit_curve(n_z, col, stroke_width=2.8 if n_z < 30 else 3.1)
            new_pill = make_pill(
                label,
                fill_color="#1D3320" if n_z == 30 else "#183038",
                stroke_color=col,
                text_color=col,
                font_size=16,
                pad_x=0.20,
                pad_y=0.11,
                weight=BOLD,
                max_width=3.85,
            ).move_to(counter_pill.get_center())
            new_cap = make_caption(cap_text)
            self.play(
                Transform(wave_curve, new_curve),
                Transform(counter_pill, new_pill),
                ReplacementTransform(cap1, new_cap),
                run_time=rt,
            )
            cap1 = new_cap
            self.wait(0.85)

        # Beat 3: What if just the FIRST zero moved off the critical line to Re(rho_1) = 0.90?
        bad_curve = make_explicit_curve(30, ALERT, stroke_width=2.7, first_sigma=0.90)
        bad_pill = make_pill(
            "If Re(ρ₁) = 0.90: huge error!",
            fill_color="#3A1F1F",
            stroke_color=ALERT,
            text_color=ALERT,
            font_size=15,
            pad_x=0.18,
            pad_y=0.11,
            weight=BOLD,
            max_width=3.85,
        ).move_to(counter_pill.get_center())
        cap_bad = make_caption("Even ONE off-line zero (Re ρ₁ = 0.90) creates wild x^0.90 swings away from the primes.")
        self.play(
            wave_curve.animate.set_stroke(opacity=0.30),
            Create(bad_curve),
            Transform(counter_pill, bad_pill),
            ReplacementTransform(cap1, cap_bad),
            run_time=1.6,
        )
        self.wait(1.3)

        cap_end = make_caption("Re(ρ) = 1/2 guarantees the tightest possible balance between primes and Li(x).")
        self.play(
            FadeOut(bad_curve),
            wave_curve.animate.set_stroke(opacity=1.0),
            Circumscribe(amp_box, color=SECONDARY, time_width=0.6),
            ReplacementTransform(cap_bad, cap_end),
            run_time=1.1,
        )
        self.wait(1.8)
        self.clear_all()

    # -----------------------------------------------------------------------
    # ACT 5: Status Today & 3-Pillar Summary
    # -----------------------------------------------------------------------
    def act5_status_and_recap(self):
        self.next_section("Act 5 - Status and Summary")

        header = make_header("ACT 5", "Status Today & Key Takeaways")

        left_stat = make_pill(
            "Verified: First 10¹³ zeros lie on Re(s) = 1/2",
            fill_color="#1D3320",
            stroke_color=SECONDARY,
            text_color=SECONDARY,
            font_size=18,
            pad_x=0.26,
            pad_y=0.14,
            weight=BOLD,
            max_width=5.95,
        ).move_to(np.array([-3.18, 2.02, 0.0]))

        right_stat = make_pill(
            "Unproven since 1859  |  $1M Millennium Prize",
            fill_color="#2D2B18",
            stroke_color=ACCENT,
            text_color=ACCENT,
            font_size=18,
            pad_x=0.26,
            pad_y=0.14,
            weight=BOLD,
            max_width=5.95,
        ).move_to(np.array([3.18, 2.02, 0.0]))

        def make_pillar_card(x_pos, accent_color, title_str, bullets):
            w, h = 3.95, 3.65
            y_c = -0.52
            box = RoundedRectangle(
                width=w, height=h, corner_radius=0.16,
                fill_color=PANEL_FILL, fill_opacity=1.0, stroke_color=accent_color, stroke_width=2.5,
            ).move_to(np.array([x_pos, y_c, 0.0]))
            top_bar = Rectangle(
                width=w - 0.50, height=0.08, fill_color=accent_color, fill_opacity=1.0, stroke_width=0,
            ).move_to(np.array([x_pos, y_c + h / 2 - 0.24, 0.0]))
            t = Text(title_str, font_size=23, color=accent_color, weight=BOLD)
            clamp_width(t, w - 0.45)
            t.move_to(np.array([x_pos, y_c + 1.12, 0.0]))
            div = Line(
                np.array([x_pos - w / 2 + 0.30, y_c + 0.70, 0.0]),
                np.array([x_pos + w / 2 - 0.30, y_c + 0.70, 0.0]),
                color=DIVIDER_COLOR, stroke_width=1.4,
            )
            blist = make_bullet_list(bullets, font_size=17, color=GREY_A, buff=0.24, max_width=w - 0.48)
            blist.move_to(np.array([x_pos, y_c - 0.50, 0.0]))
            return VGroup(box, top_bar, t, div, blist)

        p1 = make_pillar_card(
            -4.26, PRIMARY, "1. Zeta & Primes",
            [
                "- Euler product links",
                "  ζ(s) to every prime",
                "- Analytic continuation",
                "  opens the strip",
            ],
        )
        p2 = make_pillar_card(
            0.0, ACCENT, "2. Critical Line",
            [
                "- Non-trivial zeros",
                "  in 0 < Re(s) < 1",
                "- ζ(1/2 + i·t) spirals",
                "  directly through 0",
            ],
        )
        p3 = make_pillar_card(
            4.26, SECONDARY, "3. Prime Harmony",
            [
                "- Zeros set frequencies",
                "  of prime jumps",
                "- Re(ρ) = 1/2 gives",
                "  O(√x · ln x) bound",
            ],
        )

        cap = make_caption("Proving the Riemann Hypothesis would reveal the deepest order hidden in prime numbers.", color=WHITE)
        self.play(
            FadeIn(header),
            FadeIn(left_stat, shift=DOWN * 0.15),
            FadeIn(right_stat, shift=DOWN * 0.15),
            Write(cap),
            run_time=1.1,
        )
        self.play(
            LaggedStart(
                FadeIn(p1, shift=UP * 0.25),
                FadeIn(p2, shift=UP * 0.25),
                FadeIn(p3, shift=UP * 0.25),
                lag_ratio=0.25,
            ),
            run_time=1.5,
        )
        self.wait(2.8)
        self.clear_all(run_time=0.8)
