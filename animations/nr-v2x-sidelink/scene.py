from manim import *
import numpy as np

# ---------------------------------------------------------------------------
# Global configuration & Classic Palette
# ---------------------------------------------------------------------------
config.background_color = "#1C1C1C"

BG = "#1C1C1C"
PRIMARY = "#58C4DD"      # BLUE  - PC5 link, ego/data, PSSCH
SECONDARY = "#83C167"    # GREEN - clear vision, fused track, ACK, payoff
ACCENT = "#FFFF00"       # YELLOW - focus, SCI-1, control, R_min
ALERT = "#FC6255"        # RED   - hazard, blind spot, Uu delay, NACK, CRC fail
ROAD_FILL = "#2B2D32"
PANEL_FILL = "#25272C"
SUBPANEL_FILL = "#1F2126"
MUTED = "#7A7E87"
DIVIDER_COLOR = "#40444E"


# ---------------------------------------------------------------------------
# Reusable geometry & typography helpers (Text-only; no LaTeX required)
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
    pad_y=0.11,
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
    max_title_w = 6.45 - (tag.get_right()[0] + 0.28)
    clamp_width(title, max_title_w)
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


def make_bullet_list(
    lines: list[str],
    font_size=20,
    color=WHITE,
    buff=0.20,
    max_width=None,
) -> VGroup:
    items = VGroup()
    for line in lines:
        t = Text(line, font_size=font_size, color=color)
        if max_width is not None:
            clamp_width(t, max_width)
        items.add(t)
    items.arrange(DOWN, aligned_edge=LEFT, buff=buff)
    return items


def make_road(
    y_center=0.0,
    length=12.4,
    lane_height=1.15,
    lanes=2,
    x_center=0.0,
):
    total_h = lane_height * lanes
    asphalt = Rectangle(
        width=length,
        height=total_h,
        fill_color=ROAD_FILL,
        fill_opacity=1.0,
        stroke_width=0,
    ).move_to(np.array([x_center, y_center, 0.0]))
    left_x = x_center - length / 2
    right_x = x_center + length / 2
    top_edge = Line(
        np.array([left_x, y_center + total_h / 2, 0.0]),
        np.array([right_x, y_center + total_h / 2, 0.0]),
        color=GREY_B,
        stroke_width=2.5,
    )
    bot_edge = Line(
        np.array([left_x, y_center - total_h / 2, 0.0]),
        np.array([right_x, y_center - total_h / 2, 0.0]),
        color=GREY_B,
        stroke_width=2.5,
    )
    road_group = VGroup(asphalt, top_edge, bot_edge)
    if lanes == 2:
        dash = DashedLine(
            np.array([left_x + 0.15, y_center, 0.0]),
            np.array([right_x - 0.15, y_center, 0.0]),
            dash_length=0.35,
            dashed_ratio=0.52,
            color=GREY_C,
            stroke_width=2.0,
        )
        road_group.add(dash)
        y_lane2 = y_center + lane_height / 2
        y_lane1 = y_center - lane_height / 2
        return road_group, y_lane2, y_lane1
    return road_group, y_center


def make_car(
    label: str,
    color=PRIMARY,
    width=1.22,
    height=0.56,
    text_color=BLACK,
    font_size=19,
) -> VGroup:
    body = RoundedRectangle(
        width=width,
        height=height,
        corner_radius=0.12,
        fill_color=color,
        fill_opacity=1.0,
        stroke_color=WHITE,
        stroke_width=1.5,
    )
    windshield = RoundedRectangle(
        width=width * 0.22,
        height=height * 0.68,
        corner_radius=0.05,
        fill_color="#1C2833",
        fill_opacity=0.85,
        stroke_width=0,
    ).move_to(body.get_center() + RIGHT * (width * 0.26))
    antenna = Dot(
        point=body.get_top() + LEFT * (width * 0.15) + UP * 0.02,
        radius=max(0.04, height * 0.08),
        color=ACCENT,
    )
    lbl = Text(label, font_size=font_size, color=text_color, weight=BOLD)
    clamp_width(lbl, width * 0.50)
    lbl.move_to(body.get_center() + LEFT * (width * 0.10))
    return VGroup(body, windshield, antenna, lbl)


def make_truck(width=2.15, height=0.72, font_size=18) -> VGroup:
    trailer_w = width * 0.72
    cab_w = width * 0.26
    trailer = RoundedRectangle(
        width=trailer_w,
        height=height,
        corner_radius=0.07,
        fill_color="#6E737D",
        fill_opacity=1.0,
        stroke_color=GREY_B,
        stroke_width=1.5,
    )
    cab = RoundedRectangle(
        width=cab_w,
        height=height * 0.88,
        corner_radius=0.08,
        fill_color="#484C54",
        fill_opacity=1.0,
        stroke_color=GREY_B,
        stroke_width=1.5,
    )
    cab.next_to(trailer, RIGHT, buff=width * 0.02)
    windshield = RoundedRectangle(
        width=cab_w * 0.34,
        height=height * 0.62,
        corner_radius=0.04,
        fill_color="#1C2833",
        fill_opacity=0.9,
        stroke_width=0,
    ).move_to(cab.get_center() + RIGHT * (cab_w * 0.22))
    lbl = Text("Truck", font_size=font_size, color=WHITE, weight=BOLD)
    clamp_width(lbl, trailer_w * 0.78)
    lbl.move_to(trailer.get_center())
    truck = VGroup(trailer, cab, windshield, lbl)
    truck.move_to(ORIGIN)
    return truck


def make_hazard(pos=ORIGIN, scale_val=1.0) -> VGroup:
    tri = Triangle(
        fill_color=ALERT,
        fill_opacity=0.95,
        stroke_color=WHITE,
        stroke_width=2.0,
    ).scale(0.38 * scale_val)
    bang = Text("!", font_size=int(24 * scale_val), color=WHITE, weight=BOLD)
    bang.move_to(tri.get_center() + DOWN * (0.06 * scale_val))
    haz = VGroup(tri, bang).move_to(pos)
    return haz


def make_rf_waves(
    origin,
    angle=0.0,
    spread=PI * 0.55,
    color=PRIMARY,
    radii=(0.30, 0.52, 0.74),
    stroke_width=2.8,
) -> VGroup:
    waves = VGroup()
    for i, r in enumerate(radii):
        arc = Arc(
            radius=r,
            start_angle=angle - spread / 2,
            angle=spread,
            color=color,
            stroke_width=stroke_width,
            stroke_opacity=1.0 - i * 0.22,
        ).shift(origin)
        waves.add(arc)
    return waves


def make_gnb_tower(pos=ORIGIN) -> VGroup:
    mast = Polygon(
        np.array([-0.22, -0.45, 0.0]),
        np.array([0.22, -0.45, 0.0]),
        np.array([0.04, 0.30, 0.0]),
        np.array([-0.04, 0.30, 0.0]),
        fill_color=GREY_C,
        fill_opacity=0.85,
        stroke_color=WHITE,
        stroke_width=1.4,
    )
    cross1 = Line(np.array([-0.14, -0.10, 0.0]), np.array([0.14, -0.10, 0.0]), color=WHITE, stroke_width=1.3)
    cross2 = Line(np.array([-0.09, 0.12, 0.0]), np.array([0.09, 0.12, 0.0]), color=WHITE, stroke_width=1.3)
    dish = Dot(np.array([0.0, 0.35, 0.0]), radius=0.09, color=ALERT)
    lbl = Text("gNB", font_size=16, color=WHITE, weight=BOLD).next_to(dish, UP, buff=0.10)
    return VGroup(mast, cross1, cross2, dish, lbl).move_to(pos)


# ---------------------------------------------------------------------------
# Main Scene (5 chaptered Acts)
# ---------------------------------------------------------------------------
class NRV2XSidelink(Scene):
    def construct(self):
        self.act1_hook_and_problem()
        self.act2_sensor_sharing()
        self.act3_unicast_vs_groupcast()
        self.act4_sidelink_harq_mechanism()
        self.act5_cooperative_payoff_and_recap()

    def clear_all(self, run_time=0.55):
        if self.mobjects:
            self.play(*[FadeOut(m) for m in self.mobjects], run_time=run_time)

    # -----------------------------------------------------------------------
    # ACT 1: Title Card, Highway Occlusion Hook (Uu vs PC5), Problem Card
    # -----------------------------------------------------------------------
    def act1_hook_and_problem(self):
        self.next_section("Act 1 - Direct PC5 Sidelink")

        # Beat 1: Title card mirroring the user's exact topic
        title = Text("NR V2X Sidelink (Unicast / Groupcast)", font_size=44, color=WHITE, weight=BOLD)
        clamp_width(title, 12.4)
        title.move_to(np.array([0.0, 0.62, 0.0]))
        underline = Rectangle(
            width=8.6,
            height=0.07,
            fill_color=ACCENT,
            fill_opacity=1.0,
            stroke_width=0,
        ).move_to(np.array([0.0, 0.08, 0.0]))
        subtitle = Text(
            "Direct V2V Cooperative Driving with HARQ Feedback & Sensor Sharing",
            font_size=23,
            color=PRIMARY,
        )
        clamp_width(subtitle, 12.2)
        subtitle.move_to(np.array([0.0, -0.45, 0.0]))

        self.play(Write(title), run_time=1.3)
        self.play(GrowFromCenter(underline), FadeIn(subtitle, shift=UP * 0.2), run_time=0.9)
        self.wait(1.4)
        self.play(FadeOut(title), FadeOut(underline), FadeOut(subtitle), run_time=0.6)

        # Beat 2: Highway occlusion setup
        header = make_header("ACT 1", "Why Direct V2V Sidelink?")
        road, y_l2, y_l1 = make_road(y_center=-0.55, length=12.4, lane_height=1.18)
        v1 = make_car("V1", color=PRIMARY).move_to(np.array([-4.05, y_l1, 0.0]))
        truck = make_truck(width=2.15, height=0.72).move_to(np.array([-0.55, y_l1, 0.0]))
        hazard = make_hazard(np.array([3.25, y_l1, 0.0]), scale_val=1.05)
        v0 = make_car("V0", color=SECONDARY).move_to(np.array([0.85, y_l2, 0.0]))

        cap1 = make_caption("A large truck blocks V1's view of a stopped hazard — V0 in the next lane sees it.")
        self.play(FadeIn(header), Create(road), run_time=0.9)
        self.play(
            LaggedStart(FadeIn(v1), FadeIn(truck), FadeIn(v0), GrowFromCenter(hazard), lag_ratio=0.18),
            Write(cap1),
            run_time=1.4,
        )
        self.wait(0.9)

        # Beat 3: Cellular Uu (indirect via gNB) vs Direct PC5 (V2V sidelink)
        gnb = make_gnb_tower(np.array([0.0, 1.85, 0.0]))
        uu_up = DashedLine(
            v0.get_top() + UP * 0.06,
            gnb.get_bottom() + RIGHT * 0.20 + UP * 0.25,
            color=ALERT,
            dash_length=0.16,
            stroke_width=3.2,
        )
        uu_down = DashedLine(
            gnb.get_bottom() + LEFT * 0.20 + UP * 0.25,
            v1.get_top() + RIGHT * 0.28 + UP * 0.08,
            color=ALERT,
            dash_length=0.16,
            stroke_width=3.2,
        )
        uu_arrow_tip = Arrow(
            uu_down.get_end() + UR * 0.25,
            uu_down.get_end(),
            buff=0.0,
            color=ALERT,
            stroke_width=3.2,
            max_tip_length_to_length_ratio=0.7,
        )
        uu_pill = make_pill(
            "Cellular Uu: 30-100 ms (needs tower)",
            fill_color="#3A1F1F",
            stroke_color=ALERT,
            text_color=ALERT,
            font_size=17,
            pad_x=0.20,
            pad_y=0.10,
            weight=BOLD,
        ).move_to(np.array([3.65, 1.95, 0.0]))

        cap2 = make_caption("Legacy cellular Uu relays through a base station — adding latency and needing coverage.")
        self.play(FadeIn(gnb), Create(uu_up), Create(uu_down), FadeIn(uu_arrow_tip), FadeIn(uu_pill), run_time=1.3)
        self.play(ReplacementTransform(cap1, cap2), run_time=0.5)
        self.wait(1.0)

        # Highlight Direct PC5 sidelink
        uu_group = VGroup(gnb, uu_up, uu_down, uu_arrow_tip, uu_pill)
        pc5_curve = CurvedArrow(
            v0.get_left() + UP * 0.14,
            v1.get_top() + LEFT * 0.18 + UP * 0.12,
            angle=0.38,
            color=PRIMARY,
            stroke_width=5.0,
            tip_length=0.24,
        )
        rf_waves = make_rf_waves(
            v0.get_left() + LEFT * 0.08,
            angle=PI,
            spread=PI * 0.55,
            color=PRIMARY,
            radii=(0.24, 0.42, 0.60),
        )
        pc5_pill = make_pill(
            "Direct PC5: < 10 ms (works off-grid)",
            fill_color="#183038",
            stroke_color=PRIMARY,
            text_color=PRIMARY,
            font_size=17,
            pad_x=0.20,
            pad_y=0.10,
            weight=BOLD,
        ).move_to(np.array([-3.65, 1.95, 0.0]))

        cap3 = make_caption("NR V2X Sidelink (PC5) lets vehicles communicate directly at < 10 ms, even off-grid.")
        self.play(uu_group.animate.set_opacity(0.32), run_time=0.6)
        self.play(Create(pc5_curve), Create(rf_waves), FadeIn(pc5_pill, shift=DOWN * 0.15), run_time=1.3)
        self.play(ReplacementTransform(cap2, cap3), Indicate(pc5_pill, color=ACCENT), run_time=0.8)
        self.wait(1.2)

        # Beat 4: Formal Problem Statement Card
        scene_items = VGroup(road, v1, truck, hazard, v0, uu_group, pc5_curve, rf_waves, pc5_pill)
        self.play(FadeOut(scene_items), run_time=0.55)

        card = RoundedRectangle(
            width=11.8,
            height=4.05,
            corner_radius=0.20,
            fill_color=PANEL_FILL,
            fill_opacity=1.0,
            stroke_color=PRIMARY,
            stroke_width=2.6,
        ).move_to(np.array([0.0, -0.02, 0.0]))
        card_title = Text(
            "Goal: Reliable Cooperative Driving via NR V2X PC5",
            font_size=28,
            color=ACCENT,
            weight=BOLD,
        )
        clamp_width(card_title, 10.8)
        card_title.move_to(np.array([0.0, 1.32, 0.0]))
        card_div = Line(
            np.array([-5.25, 0.90, 0.0]),
            np.array([5.25, 0.90, 0.0]),
            color=DIVIDER_COLOR,
            stroke_width=1.6,
        )

        b1_tag = make_pill("1", fill_color=PRIMARY, stroke_color=PRIMARY, text_color=BLACK, font_size=18, pad_x=0.14, pad_y=0.06, weight=BOLD)
        b1_txt = Text("Sensor Sharing (CPM): broadcast occluded objects so peers 'see through' obstacles.", font_size=21, color=WHITE)
        clamp_width(b1_txt, 9.8)
        row1 = VGroup(b1_tag, b1_txt).arrange(RIGHT, buff=0.28)

        b2_tag = make_pill("2", fill_color=ACCENT, stroke_color=ACCENT, text_color=BLACK, font_size=18, pad_x=0.14, pad_y=0.06, weight=BOLD)
        b2_txt = Text("Unicast & Groupcast: match link topology to 1-to-1 maneuvers or 1-to-N platoons.", font_size=21, color=WHITE)
        clamp_width(b2_txt, 9.8)
        row2 = VGroup(b2_tag, b2_txt).arrange(RIGHT, buff=0.28)

        b3_tag = make_pill("3", fill_color=SECONDARY, stroke_color=SECONDARY, text_color=BLACK, font_size=18, pad_x=0.14, pad_y=0.06, weight=BOLD)
        b3_txt = Text("PSFCH HARQ Feedback: fast ACK/NACK & retransmission for >99.99% reliability.", font_size=21, color=WHITE)
        clamp_width(b3_txt, 9.8)
        row3 = VGroup(b3_tag, b3_txt).arrange(RIGHT, buff=0.28)

        rows = VGroup(row1, row2, row3).arrange(DOWN, aligned_edge=LEFT, buff=0.46)
        rows.move_to(np.array([0.0, -0.45, 0.0]))

        cap4 = make_caption("Three building blocks turn independent cars into a cooperative driving system.")
        self.play(FadeIn(card), Write(card_title), Create(card_div), ReplacementTransform(cap3, cap4), run_time=1.0)
        self.play(LaggedStart(FadeIn(row1, shift=RIGHT * 0.2), FadeIn(row2, shift=RIGHT * 0.2), FadeIn(row3, shift=RIGHT * 0.2), lag_ratio=0.35), run_time=1.6)
        self.wait(2.2)
        self.clear_all()

    # -----------------------------------------------------------------------
    # ACT 2: Direct Sensor Sharing (Collective Perception Message / CPM)
    # -----------------------------------------------------------------------
    def act2_sensor_sharing(self):
        self.next_section("Act 2 - Sensor Sharing CPM")

        header = make_header("ACT 2", "Direct Sensor Sharing (Collective Perception)")
        road, y_l2, y_l1 = make_road(y_center=-0.25, length=12.4, lane_height=1.18)
        v1 = make_car("V1", color=PRIMARY).move_to(np.array([-4.35, y_l1, 0.0]))
        truck = make_truck(width=2.15, height=0.72).move_to(np.array([-1.05, y_l1, 0.0]))
        hazard = make_hazard(np.array([2.95, y_l1, 0.0]), scale_val=1.05)
        v0 = make_car("V0", color=SECONDARY).move_to(np.array([0.35, y_l2, 0.0]))

        cap1 = make_caption("V1's own camera and radar terminate at the truck's rear bumper.")
        self.play(FadeIn(header), Create(road), FadeIn(v1), FadeIn(truck), FadeIn(v0), FadeIn(hazard), Write(cap1), run_time=1.1)

        # Beat 2: V1 occluded FOV + red blind spot
        truck_left = truck.get_left()[0]
        truck_right = truck.get_right()[0]
        v1_nose = v1.get_right() + LEFT * 0.05
        v1_cone = Polygon(
            v1_nose + UP * 0.14,
            np.array([truck_left - 0.02, y_l1 + 0.50, 0.0]),
            np.array([truck_left - 0.02, y_l1 - 0.50, 0.0]),
            v1_nose + DOWN * 0.14,
            fill_color=PRIMARY,
            fill_opacity=0.28,
            stroke_color=PRIMARY,
            stroke_width=2.0,
        )
        v1_fov_lbl = make_pill(
            "V1 FOV (Blocked)",
            fill_color="#183038",
            stroke_color=PRIMARY,
            text_color=PRIMARY,
            font_size=16,
            pad_x=0.16,
            pad_y=0.07,
        ).move_to(np.array([-4.05, 1.32, 0.0]))

        blind_rect = Rectangle(
            width=4.35,
            height=0.96,
            fill_color=ALERT,
            fill_opacity=0.18,
            stroke_width=0,
        ).move_to(np.array([truck_right + 2.25, y_l1, 0.0]))
        blind_border = DashedVMobject(
            Rectangle(width=4.35, height=0.96, stroke_color=ALERT, stroke_width=2.2),
            num_dashes=28,
        ).move_to(blind_rect.get_center())
        blind_zone = VGroup(blind_rect, blind_border)
        blind_lbl = Text("Occluded Blind Spot", font_size=19, color=ALERT, weight=BOLD).move_to(
            np.array([blind_rect.get_center()[0], -1.82, 0.0])
        )

        self.play(DrawBorderThenFill(v1_cone), FadeIn(v1_fov_lbl), run_time=0.9)
        self.play(FadeIn(blind_zone), FadeIn(blind_lbl), run_time=0.9)
        self.wait(0.8)

        # Beat 3: V0 clear sensor cone detects hazard
        v0_nose = v0.get_right() + LEFT * 0.05
        v0_cone = Polygon(
            v0_nose + UP * 0.14,
            np.array([4.35, y_l2 + 0.44, 0.0]),
            np.array([4.35, y_l1 - 0.36, 0.0]),
            v0_nose + DOWN * 0.14,
            fill_color=SECONDARY,
            fill_opacity=0.26,
            stroke_color=SECONDARY,
            stroke_width=2.0,
        )
        v0_lbl = make_pill(
            "V0 Detects Hazard",
            fill_color="#1D3320",
            stroke_color=SECONDARY,
            text_color=SECONDARY,
            font_size=16,
            pad_x=0.16,
            pad_y=0.07,
        ).move_to(np.array([3.95, 1.32, 0.0]))
        cap2 = make_caption("V0 has a clear line of sight and detects the stopped hazard in Lane 1.")

        self.play(DrawBorderThenFill(v0_cone), FadeIn(v0_lbl), ReplacementTransform(cap1, cap2), run_time=1.0)
        self.play(Indicate(hazard, color=ACCENT, scale_factor=1.22), run_time=0.7)
        self.wait(0.7)

        # Beat 4: CPM Packet over PC5
        cpm_bar = make_pill(
            "PC5 CPM:  [ Obj: Hazard  |  Pos: (x, y)  |  Vel: 0 m/s  |  ~300 B ]",
            fill_color=PANEL_FILL,
            stroke_color=ACCENT,
            text_color=WHITE,
            font_size=18,
            pad_x=0.28,
            pad_y=0.12,
            weight=BOLD,
            max_width=11.8,
        ).move_to(np.array([0.0, 2.22, 0.0]))

        cpm_path = ArcBetweenPoints(
            v0.get_left() + UP * 0.18,
            v1.get_top() + UP * 0.15,
            angle=0.45,
            color=PRIMARY,
            stroke_width=2.6,
        )
        cpm_chip = make_pill(
            "CPM",
            fill_color=ACCENT,
            stroke_color=WHITE,
            text_color=BLACK,
            font_size=16,
            pad_x=0.16,
            pad_y=0.07,
            stroke_width=1.5,
            weight=BOLD,
        ).move_to(cpm_path.get_start())
        rf_waves = make_rf_waves(
            v0.get_left() + LEFT * 0.08,
            angle=PI,
            spread=PI * 0.55,
            color=ACCENT,
            radii=(0.24, 0.42, 0.60),
        )
        cap3 = make_caption("V0 broadcasts a compact Collective Perception Message (CPM) directly over PC5.")
        self.play(FadeIn(cpm_bar, shift=DOWN * 0.15), Create(rf_waves), Create(cpm_path), ReplacementTransform(cap2, cap3), run_time=0.9)
        self.play(FadeIn(cpm_chip), run_time=0.25)
        self.play(MoveAlongPath(cpm_chip, cpm_path), run_time=1.8, rate_func=smooth)
        self.play(FadeOut(cpm_chip), FadeOut(rf_waves), run_time=0.35)

        # Beat 5: See-through fusion payoff
        sightline = DashedLine(
            v1.get_right() + RIGHT * 0.05,
            hazard.get_left() + LEFT * 0.12,
            color=SECONDARY,
            dash_length=0.20,
            stroke_width=3.4,
            stroke_opacity=0.88,
        ).set_z_index(2)
        truck[3].set_z_index(5)
        detect_box = DashedVMobject(
            Square(side_length=0.92, stroke_color=SECONDARY, stroke_width=2.8),
            num_dashes=20,
        ).move_to(hazard.get_center())
        fused_lbl = make_pill(
            "Fused Track (Visible to V1)",
            fill_color="#1D3320",
            stroke_color=SECONDARY,
            text_color=SECONDARY,
            font_size=17,
            pad_x=0.18,
            pad_y=0.08,
            weight=BOLD,
        ).move_to(np.array([2.95, -1.85, 0.0]))
        cap4 = make_caption("V1 fuses V0's CPM to 'see through' the truck before the hazard enters local range.")

        self.play(
            FadeOut(blind_zone),
            FadeOut(blind_lbl),
            FadeOut(cpm_path),
            Indicate(v1, color=SECONDARY, scale_factor=1.10),
            ReplacementTransform(cap3, cap4),
            run_time=0.8,
        )
        self.play(Create(sightline), Create(detect_box), FadeIn(fused_lbl, shift=UP * 0.15), run_time=1.1)
        self.play(Indicate(detect_box, color=ACCENT, scale_factor=1.15), run_time=0.7)
        self.wait(1.6)
        self.clear_all()

    # -----------------------------------------------------------------------
    # ACT 3: Unicast (1-to-1) vs. Groupcast (1-to-Many)
    # -----------------------------------------------------------------------
    def act3_unicast_vs_groupcast(self):
        self.next_section("Act 3 - Unicast vs Groupcast")

        header = make_header("ACT 3", "NR V2X Cast Modes: Unicast vs. Groupcast")

        # Panel frames
        left_panel = RoundedRectangle(
            width=6.05,
            height=5.20,
            corner_radius=0.18,
            fill_color=PANEL_FILL,
            fill_opacity=1.0,
            stroke_color=PRIMARY,
            stroke_width=2.5,
        ).move_to(np.array([-3.25, -0.02, 0.0]))

        right_panel = RoundedRectangle(
            width=6.05,
            height=5.20,
            corner_radius=0.18,
            fill_color=PANEL_FILL,
            fill_opacity=1.0,
            stroke_color=SECONDARY,
            stroke_width=2.5,
        ).move_to(np.array([3.25, -0.02, 0.0]))

        l_title = Text("UNICAST (1-to-1)", font_size=24, color=PRIMARY, weight=BOLD).move_to(np.array([-3.25, 2.18, 0.0]))
        l_sub = Text("PC5-RRC Pairwise Link", font_size=17, color=GREY_B).move_to(np.array([-3.25, 1.78, 0.0]))

        r_title = Text("GROUPCAST (1-to-Many)", font_size=24, color=SECONDARY, weight=BOLD).move_to(np.array([3.25, 2.18, 0.0]))
        r_sub = Text("Platoon / Zone Multicast", font_size=17, color=GREY_B).move_to(np.array([3.25, 1.78, 0.0]))

        cap1 = make_caption("NR V2X picks the right cast mode for each driving task and HARQ requirement.")
        self.play(
            FadeIn(header),
            Create(left_panel),
            Create(right_panel),
            Write(l_title),
            FadeIn(l_sub),
            Write(r_title),
            FadeIn(r_sub),
            Write(cap1),
            run_time=1.3,
        )

        # ---- LEFT PANEL: Unicast negotiation & merge ----
        l_road, ly2, ly1 = make_road(y_center=0.40, length=5.45, lane_height=0.78, lanes=2, x_center=-3.25)
        u_v1 = make_car("V1", color=PRIMARY, width=0.92, height=0.42, font_size=15).move_to(np.array([-4.78, ly1, 0.0]))
        u_v2 = make_car("V2", color=ACCENT, width=0.92, height=0.42, font_size=15).move_to(np.array([-3.28, ly2, 0.0]))
        u_haz = make_hazard(np.array([-1.32, ly1, 0.0]), scale_val=0.74)

        self.play(Create(l_road), FadeIn(u_v1), FadeIn(u_v2), GrowFromCenter(u_haz), run_time=0.9)

        req_arrow = Arrow(
            u_v1.get_top() + RIGHT * 0.08 + UP * 0.04,
            u_v2.get_left() + DOWN * 0.06 + LEFT * 0.04,
            buff=0.05,
            color=PRIMARY,
            stroke_width=3.2,
            max_tip_length_to_length_ratio=0.22,
        )
        req_lbl = make_pill(
            "1. Merge Req",
            fill_color="#183038",
            stroke_color=PRIMARY,
            text_color=PRIMARY,
            font_size=14,
            pad_x=0.12,
            pad_y=0.05,
        ).move_to(np.array([-4.62, 1.32, 0.0]))

        cap2 = make_caption("Unicast: V1 negotiates directly with V2 over a paired PC5-RRC link.")
        self.play(Create(req_arrow), FadeIn(req_lbl), ReplacementTransform(cap1, cap2), run_time=0.9)
        self.wait(0.6)

        ack_arrow = Arrow(
            u_v2.get_bottom() + LEFT * 0.14 + DOWN * 0.04,
            u_v1.get_right() + UP * 0.04 + RIGHT * 0.04,
            buff=0.05,
            color=SECONDARY,
            stroke_width=3.2,
            max_tip_length_to_length_ratio=0.22,
        )
        ack_lbl = make_pill(
            "2. Gap OK + ACK",
            fill_color="#1D3320",
            stroke_color=SECONDARY,
            text_color=SECONDARY,
            font_size=14,
            pad_x=0.12,
            pad_y=0.05,
        ).move_to(np.array([-2.22, 1.32, 0.0]))

        self.play(Create(ack_arrow), FadeIn(ack_lbl), run_time=0.9)
        self.wait(0.5)

        # Merge animation: V2 advances slightly right to open gap, V1 merges up into Lane 2 behind V2
        merge_curve = CubicBezier(
            u_v1.get_center(),
            np.array([-3.95, ly1, 0.0]),
            np.array([-3.85, ly2, 0.0]),
            np.array([-3.35, ly2, 0.0]),
        )
        merge_trace = DashedVMobject(merge_curve.copy().set_stroke(SECONDARY, 2.2), num_dashes=18)
        self.play(FadeOut(req_arrow), FadeOut(ack_arrow), Create(merge_trace), run_time=0.5)
        self.play(
            u_v2.animate.move_to(np.array([-1.95, ly2, 0.0])),
            MoveAlongPath(u_v1, merge_curve),
            run_time=1.8,
            rate_func=smooth,
        )
        self.play(FadeOut(merge_trace), run_time=0.35)

        l_bullets = make_bullet_list(
            [
                "- Paired Source -> Dest L2 ID",
                "- Bidirectional ACK / NACK HARQ",
                "- Lane-change & merge negotiation",
            ],
            font_size=17,
            color=GREY_A,
            buff=0.20,
            max_width=5.35,
        ).move_to(np.array([-3.25, -1.55, 0.0]))
        l_bullets_box = RoundedRectangle(
            width=5.50,
            height=1.60,
            corner_radius=0.12,
            fill_color=SUBPANEL_FILL,
            fill_opacity=1.0,
            stroke_color=DIVIDER_COLOR,
            stroke_width=1.4,
        ).move_to(np.array([-3.25, -1.55, 0.0]))
        self.play(FadeIn(l_bullets_box), LaggedStart(*[FadeIn(b, shift=RIGHT * 0.12) for b in l_bullets], lag_ratio=0.22), run_time=1.0)
        self.wait(0.6)

        # ---- RIGHT PANEL: Groupcast platoon & 2 HARQ options ----
        r_road, ry = make_road(y_center=0.22, length=5.45, lane_height=0.78, lanes=1, x_center=3.25)
        g_v3 = make_car("V3", color=MUTED, width=0.86, height=0.40, font_size=14, text_color=WHITE).move_to(np.array([1.10, ry, 0.0]))
        g_v2 = make_car("V2", color=PRIMARY, width=0.86, height=0.40, font_size=14).move_to(np.array([2.40, ry, 0.0]))
        g_v1 = make_car("V1", color=PRIMARY, width=0.86, height=0.40, font_size=14).move_to(np.array([3.70, ry, 0.0]))
        g_v0 = make_car("V0", color=SECONDARY, width=0.86, height=0.40, font_size=14).move_to(np.array([5.02, ry, 0.0]))

        # R_min bracket spanning V2 to V0 (V3 sits outside)
        rmin_y = -0.34
        rmin_line = DashedLine(
            np.array([1.90, rmin_y, 0.0]),
            np.array([5.50, rmin_y, 0.0]),
            color=ACCENT,
            dash_length=0.14,
            stroke_width=2.2,
        )
        rmin_tick_l = Line(np.array([1.90, rmin_y - 0.10, 0.0]), np.array([1.90, rmin_y + 0.10, 0.0]), color=ACCENT, stroke_width=2.2)
        rmin_tick_r = Line(np.array([5.50, rmin_y - 0.10, 0.0]), np.array([5.50, rmin_y + 0.10, 0.0]), color=ACCENT, stroke_width=2.2)
        rmin_lbl = Text("Range R_min (V3 outside)", font_size=15, color=ACCENT, weight=BOLD).move_to(np.array([3.70, -0.60, 0.0]))

        cap3 = make_caption("Groupcast: one V0 transmission reaches multiple platoon or zone members at once.")
        self.play(
            Create(r_road),
            LaggedStart(FadeIn(g_v3), FadeIn(g_v2), FadeIn(g_v1), FadeIn(g_v0), lag_ratio=0.12),
            ReplacementTransform(cap2, cap3),
            run_time=1.0,
        )
        self.play(Create(rmin_line), Create(rmin_tick_l), Create(rmin_tick_r), FadeIn(rmin_lbl), run_time=0.8)

        # Broadcast waves from V0 leftwards (cleanly above road top & feedback pills)
        g_waves = make_rf_waves(
            g_v0.get_left() + LEFT * 0.05,
            angle=PI,
            spread=PI * 0.65,
            color=SECONDARY,
            radii=(0.24, 0.44, 0.64),
        )
        bcast_pill = make_pill(
            "Brake / CPM",
            fill_color="#1D3320",
            stroke_color=SECONDARY,
            text_color=SECONDARY,
            font_size=14,
            pad_x=0.13,
            pad_y=0.05,
        ).move_to(np.array([3.25, 1.40, 0.0]))
        bcast_arc = DashedLine(
            np.array([g_v0.get_center()[0], 1.10, 0.0]),
            np.array([g_v3.get_center()[0], 1.10, 0.0]),
            color=SECONDARY,
            dash_length=0.18,
            stroke_width=2.4,
        )
        self.play(Create(g_waves), Create(bcast_arc), FadeIn(bcast_pill), run_time=1.0)
        self.play(FadeOut(g_waves), run_time=0.4)

        # Two HARQ option cards
        opt1_box = RoundedRectangle(
            width=5.50,
            height=0.68,
            corner_radius=0.10,
            fill_color=SUBPANEL_FILL,
            fill_opacity=1.0,
            stroke_color=DIVIDER_COLOR,
            stroke_width=1.6,
        ).move_to(np.array([3.25, -1.16, 0.0]))
        opt1_txt = Text("Opt 1 (NACK-only): V2 sends NACK; V3 silent", font_size=16, color=WHITE)
        clamp_width(opt1_txt, 5.15)
        opt1_txt.move_to(opt1_box.get_center())

        opt2_box = RoundedRectangle(
            width=5.50,
            height=0.68,
            corner_radius=0.10,
            fill_color=SUBPANEL_FILL,
            fill_opacity=1.0,
            stroke_color=DIVIDER_COLOR,
            stroke_width=1.6,
        ).move_to(np.array([3.25, -2.02, 0.0]))
        opt2_txt = Text("Opt 2 (ACK/NACK): per-member ACK & NACK", font_size=16, color=WHITE)
        clamp_width(opt2_txt, 5.15)
        opt2_txt.move_to(opt2_box.get_center())

        self.play(FadeIn(opt1_box), FadeIn(opt1_txt), FadeIn(opt2_box), FadeIn(opt2_txt), run_time=0.8)

        # Animate Option 1 (pills cleanly in open band at y=0.82 between road top 0.61 and bcast_arc 1.10)
        nack_v2 = make_pill(
            "NACK",
            fill_color=ALERT,
            stroke_color=WHITE,
            text_color=WHITE,
            font_size=12,
            pad_x=0.10,
            pad_y=0.04,
            stroke_width=1.2,
            weight=BOLD,
        ).move_to(np.array([g_v2.get_center()[0], 0.84, 0.0]))
        silent_v3 = Text("silent", font_size=14, color=GREY_B).move_to(np.array([g_v3.get_center()[0], 0.84, 0.0]))
        cap4 = make_caption("Option 1 saves resources: only failed receivers within R_min transmit NACK.")
        self.play(
            opt1_box.animate.set_stroke(ACCENT, 2.5),
            FadeIn(nack_v2, shift=UP * 0.1),
            FadeIn(silent_v3),
            ReplacementTransform(cap3, cap4),
            run_time=0.9,
        )
        self.play(Circumscribe(nack_v2, color=ACCENT, time_width=0.6, buff=0.04), run_time=0.7)
        self.wait(0.8)

        # Animate Option 2
        ack_v1 = make_pill(
            "ACK",
            fill_color=SECONDARY,
            stroke_color=WHITE,
            text_color=BLACK,
            font_size=12,
            pad_x=0.10,
            pad_y=0.04,
            stroke_width=1.2,
            weight=BOLD,
        ).move_to(np.array([g_v1.get_center()[0], 0.84, 0.0]))
        cap5 = make_caption("Option 2 gives per-member ACK/NACK feedback for strict platoon reliability.")
        self.play(
            opt1_box.animate.set_stroke(DIVIDER_COLOR, 1.6),
            opt2_box.animate.set_stroke(SECONDARY, 2.5),
            FadeOut(silent_v3),
            FadeIn(ack_v1, shift=UP * 0.1),
            ReplacementTransform(cap4, cap5),
            run_time=0.9,
        )
        self.play(
            Circumscribe(ack_v1, color=SECONDARY, time_width=0.6, buff=0.04),
            Circumscribe(nack_v2, color=ALERT, time_width=0.6, buff=0.04),
            run_time=0.7,
        )
        self.wait(1.8)
        self.clear_all()

    # -----------------------------------------------------------------------
    # ACT 4: Inside PC5 — 2-Stage SCI & PSFCH HARQ Feedback Loop
    # -----------------------------------------------------------------------
    def act4_sidelink_harq_mechanism(self):
        self.next_section("Act 4 - Sidelink Channels and HARQ")

        header = make_header("ACT 4", "Inside PC5: 2-Stage SCI & HARQ Feedback Loop")

        # Grid geometry (5 slots x 3 subchannels)
        n_cols, n_rows = 5, 3
        cell_w, cell_h = 1.48, 1.12
        grid_w = n_cols * cell_w
        grid_h = n_rows * cell_h
        grid_cx, grid_cy = -1.62, -0.05
        x0 = grid_cx - grid_w / 2     # -5.32
        y0 = grid_cy - grid_h / 2     # -1.73

        grid_cells = VGroup()
        for r in range(n_rows):
            for c in range(n_cols):
                rect = Rectangle(
                    width=cell_w,
                    height=cell_h,
                    fill_color=PANEL_FILL,
                    fill_opacity=0.65,
                    stroke_color=DIVIDER_COLOR,
                    stroke_width=1.4,
                ).move_to(np.array([x0 + (c + 0.5) * cell_w, y0 + (r + 0.5) * cell_h, 0.0]))
                grid_cells.add(rect)

        col_names = ["Slot t", "t+1", "t+2", "t+3", "t+4"]
        col_labels = VGroup()
        for c, cname in enumerate(col_names):
            lbl = Text(cname, font_size=17, color=GREY_A, weight=BOLD).move_to(
                np.array([x0 + (c + 0.5) * cell_w, y0 + grid_h + 0.30, 0.0])
            )
            col_labels.add(lbl)

        row_names = ["Subch 2", "Subch 1", "Subch 0"]  # top to bottom
        row_labels = VGroup()
        for i, rname in enumerate(row_names):
            r_idx = n_rows - 1 - i
            lbl = Text(rname, font_size=15, color=GREY_B).move_to(
                np.array([x0 - 0.52, y0 + (r_idx + 0.5) * cell_h, 0.0])
            )
            row_labels.add(lbl)

        time_axis_lbl = Text("Time (Slots)  ->", font_size=17, color=GREY_B).move_to(
            np.array([grid_cx, y0 - 0.42, 0.0])
        )
        freq_axis_lbl = Text("Freq", font_size=17, color=GREY_B).rotate(PI / 2).move_to(
            np.array([x0 - 1.15, grid_cy, 0.0])
        )

        # Right-side Protocol Status Cards (3 stacked cards)
        panel_cx = 4.42
        card_w, card_h = 3.92, 1.24

        def make_status_card(y_pos, step_title, line1, line2, border_color=DIVIDER_COLOR, title_color=WHITE):
            box = RoundedRectangle(
                width=card_w,
                height=card_h,
                corner_radius=0.12,
                fill_color=PANEL_FILL,
                fill_opacity=1.0,
                stroke_color=border_color,
                stroke_width=2.0,
            ).move_to(np.array([panel_cx, y_pos, 0.0]))
            t_head = Text(step_title, font_size=17, color=title_color, weight=BOLD)
            clamp_width(t_head, card_w - 0.34)
            t_l1 = Text(line1, font_size=15, color=GREY_A)
            clamp_width(t_l1, card_w - 0.34)
            t_l2 = Text(line2, font_size=15, color=GREY_A)
            clamp_width(t_l2, card_w - 0.34)
            content = VGroup(t_head, t_l1, t_l2).arrange(DOWN, aligned_edge=LEFT, buff=0.12)
            content.move_to(box.get_center())
            return VGroup(box, content)

        card1 = make_status_card(
            1.28,
            "1. 2-Stage SCI (Slot t)",
            "SCI-1: sched & MCS (all UEs)",
            "SCI-2: L2 IDs, cast, HARQ ID",
            border_color=DIVIDER_COLOR,
            title_color=ACCENT,
        )
        card2 = make_status_card(
            -0.08,
            "2. PSFCH Feedback (t+2)",
            "V1: CRC OK  ->  ACK",
            "V2: Collision  ->  NACK",
            border_color=DIVIDER_COLOR,
            title_color=ALERT,
        )
        card3 = make_status_card(
            -1.44,
            "3. Retx & Combine (t+4)",
            "RV1 retx + Soft Combine OK",
            "Target reliability: >99.99%",
            border_color=DIVIDER_COLOR,
            title_color=SECONDARY,
        )
        status_cards = VGroup(card1, card2, card3)
        status_cards.set_opacity(0.28)

        cap1 = make_caption("NR V2X schedules direct transmissions across time slots and frequency subchannels.")
        self.play(
            FadeIn(header),
            Create(grid_cells),
            FadeIn(col_labels),
            FadeIn(row_labels),
            FadeIn(time_axis_lbl),
            FadeIn(freq_axis_lbl),
            FadeIn(status_cards),
            Write(cap1),
            run_time=1.3,
        )

        # ---- Step 1: Slot t -> PSCCH (SCI-1) + PSSCH (SCI-2 + Data) ----
        s0_cx = x0 + 0.5 * cell_w
        s0_top = y0 + 2 * cell_h  # spans Subch 0 and Subch 1 -> center at y0 + cell_h
        pssch_t = Rectangle(
            width=cell_w - 0.10,
            height=2 * cell_h - 0.10,
            fill_color=PRIMARY,
            fill_opacity=0.88,
            stroke_color=WHITE,
            stroke_width=1.8,
        ).move_to(np.array([s0_cx, y0 + cell_h, 0.0]))
        pscch_t = Rectangle(
            width=cell_w * 0.56,
            height=cell_h * 0.62,
            fill_color=ACCENT,
            fill_opacity=0.95,
            stroke_color=BLACK,
            stroke_width=1.6,
        ).move_to(np.array([pssch_t.get_left()[0] + cell_w * 0.28, pssch_t.get_top()[1] - cell_h * 0.31, 0.0]))
        pscch_t_lbl = VGroup(
            Text("PSCCH", font_size=12, color=BLACK, weight=BOLD),
            Text("SCI-1", font_size=12, color=BLACK, weight=BOLD),
        ).arrange(DOWN, buff=0.03).move_to(pscch_t.get_center())
        pssch_t_lbl = VGroup(
            Text("PSSCH", font_size=15, color=BLACK, weight=BOLD),
            Text("SCI-2", font_size=14, color=BLACK),
            Text("+ Data", font_size=14, color=BLACK),
        ).arrange(DOWN, buff=0.05).move_to(pssch_t.get_center() + DOWN * 0.30)

        cap2 = make_caption("Slot t: 1st-stage SCI-1 reserves resources; 2nd-stage SCI-2 identifies cast & HARQ ID.")
        self.play(
            GrowFromEdge(pssch_t, LEFT),
            FadeIn(pssch_t_lbl),
            FadeIn(pscch_t),
            FadeIn(pscch_t_lbl),
            card1.animate.set_opacity(1.0),
            card1[0].animate.set_stroke(ACCENT, 2.6),
            ReplacementTransform(cap1, cap2),
            run_time=1.2,
        )
        self.wait(1.0)

        # ---- Step 2: Decoding result (V1 OK, V2 CRC fail) ----
        fail_border = SurroundingRectangle(pssch_t, color=ALERT, stroke_width=4.0, buff=0.03)
        crc_badge = make_pill(
            "V2: CRC FAIL",
            fill_color="#3A1F1F",
            stroke_color=ALERT,
            text_color=ALERT,
            font_size=13,
            pad_x=0.10,
            pad_y=0.05,
            weight=BOLD,
        ).move_to(np.array([s0_cx, y0 - 0.22, 0.0]))
        cap3 = make_caption("At receivers: V1 decodes cleanly, while V2 suffers interference and fails CRC.")
        self.play(Create(fail_border), FadeIn(crc_badge, shift=DOWN * 0.08), ReplacementTransform(cap2, cap3), run_time=0.9)
        self.play(Indicate(fail_border, color=ALERT, scale_factor=1.06), run_time=0.6)
        self.wait(0.7)

        # ---- Step 3: Slot t+2 PSFCH ACK/NACK ----
        s2_right = x0 + 3 * cell_w
        psfch_w = 0.34
        psfch_ack = Rectangle(
            width=psfch_w,
            height=cell_h - 0.14,
            fill_color=SECONDARY,
            fill_opacity=0.95,
            stroke_color=WHITE,
            stroke_width=1.5,
        ).move_to(np.array([s2_right - psfch_w / 2 - 0.04, y0 + 1.5 * cell_h, 0.0]))
        psfch_ack_txt = Text("A", font_size=17, color=BLACK, weight=BOLD).move_to(psfch_ack.get_center())

        psfch_nack = Rectangle(
            width=psfch_w,
            height=cell_h - 0.14,
            fill_color=ALERT,
            fill_opacity=0.95,
            stroke_color=WHITE,
            stroke_width=1.5,
        ).move_to(np.array([s2_right - psfch_w / 2 - 0.04, y0 + 0.5 * cell_h, 0.0]))
        psfch_nack_txt = Text("N", font_size=17, color=WHITE, weight=BOLD).move_to(psfch_nack.get_center())

        ack_tag = make_pill(
            "ACK",
            fill_color="#1D3320",
            stroke_color=SECONDARY,
            text_color=SECONDARY,
            font_size=12,
            pad_x=0.09,
            pad_y=0.04,
            weight=BOLD,
        ).next_to(psfch_ack, LEFT, buff=0.08)
        nack_tag = make_pill(
            "NACK",
            fill_color="#3A1F1F",
            stroke_color=ALERT,
            text_color=ALERT,
            font_size=12,
            pad_x=0.09,
            pad_y=0.04,
            weight=BOLD,
        ).next_to(psfch_nack, LEFT, buff=0.08)

        fb_arrow = CurvedArrow(
            pssch_t.get_right() + DOWN * 0.20,
            psfch_nack.get_left() + LEFT * 0.72 + DOWN * 0.02,
            angle=0.22,
            color=ALERT,
            stroke_width=3.2,
            tip_length=0.20,
        )
        # Note: draw cleanly from Slot t bottom-center below Subch0? Wait, straight arc over Subch0 inside grid might pass near ACK/NACK label.
        # Better: route slightly beneath the grid edge to stay crystal clear!
        fb_arrow = CurvedArrow(
            np.array([s0_cx + 0.12, y0 + 0.04, 0.0]),
            np.array([psfch_nack.get_center()[0] - 0.06, y0 + 0.04, 0.0]),
            angle=0.28,
            color=ALERT,
            stroke_width=3.2,
            tip_length=0.20,
        )
        cap4 = make_caption("Slot t+2: receivers return HARQ ACK/NACK on PSFCH (trailing symbols of the slot).")
        self.play(
            FadeOut(fail_border),
            FadeOut(crc_badge),
            Create(fb_arrow),
            GrowFromCenter(psfch_ack),
            FadeIn(psfch_ack_txt),
            GrowFromCenter(psfch_nack),
            FadeIn(psfch_nack_txt),
            FadeIn(ack_tag),
            FadeIn(nack_tag),
            card2.animate.set_opacity(1.0),
            card2[0].animate.set_stroke(ALERT, 2.6),
            ReplacementTransform(cap3, cap4),
            run_time=1.3,
        )
        self.play(Indicate(psfch_nack, color=ACCENT, scale_factor=1.18), Indicate(nack_tag, color=ACCENT), run_time=0.7)
        self.wait(0.8)

        # ---- Step 4: Slot t+4 Retransmission (RV1) + Soft Combining + Final ACK ----
        s4_cx = x0 + 4.5 * cell_w
        retx_arrow = CurvedArrow(
            psfch_nack.get_right() + RIGHT * 0.04,
            np.array([x0 + 4 * cell_w + 0.04, y0 + 0.72, 0.0]),
            angle=-0.28,
            color=ACCENT,
            stroke_width=3.2,
            tip_length=0.20,
        )
        pssch_retx = Rectangle(
            width=cell_w - 0.10,
            height=2 * cell_h - 0.10,
            fill_color=PRIMARY,
            fill_opacity=0.90,
            stroke_color=SECONDARY,
            stroke_width=3.4,
        ).move_to(np.array([s4_cx, y0 + cell_h, 0.0]))
        pscch_retx = Rectangle(
            width=cell_w * 0.56,
            height=cell_h * 0.62,
            fill_color=ACCENT,
            fill_opacity=0.95,
            stroke_color=BLACK,
            stroke_width=1.6,
        ).move_to(np.array([pssch_retx.get_left()[0] + cell_w * 0.28, pssch_retx.get_top()[1] - cell_h * 0.31, 0.0]))
        pscch_retx_lbl = VGroup(
            Text("PSCCH", font_size=12, color=BLACK, weight=BOLD),
            Text("SCI-1", font_size=12, color=BLACK, weight=BOLD),
        ).arrange(DOWN, buff=0.03).move_to(pscch_retx.get_center())
        pssch_retx_lbl = VGroup(
            Text("PSSCH", font_size=15, color=BLACK, weight=BOLD),
            Text("Retx", font_size=14, color=BLACK, weight=BOLD),
            Text("(RV1)", font_size=14, color=BLACK),
        ).arrange(DOWN, buff=0.05).move_to(pssch_retx.get_center() + DOWN * 0.30)

        final_ack = make_pill(
            "CRC OK  ACK",
            fill_color=SECONDARY,
            stroke_color=WHITE,
            text_color=BLACK,
            font_size=13,
            pad_x=0.10,
            pad_y=0.05,
            weight=BOLD,
        ).move_to(np.array([s4_cx, y0 + 2.30 * cell_h, 0.0]))

        cap5 = make_caption("Slot t+4: RV1 retransmission soft-combines with Slot t -> CRC OK and >99.99% reliability.")
        self.play(
            Create(retx_arrow),
            GrowFromEdge(pssch_retx, LEFT),
            FadeIn(pssch_retx_lbl),
            FadeIn(pscch_retx),
            FadeIn(pscch_retx_lbl),
            ReplacementTransform(cap4, cap5),
            run_time=1.3,
        )
        self.play(
            FadeIn(final_ack, shift=UP * 0.12),
            card3.animate.set_opacity(1.0),
            card3[0].animate.set_stroke(SECONDARY, 2.8),
            run_time=0.9,
        )
        self.play(Circumscribe(card3[0], color=SECONDARY, time_width=0.6), run_time=0.9)
        self.wait(1.8)
        self.clear_all()

    # -----------------------------------------------------------------------
    # ACT 5: Synchronized Cooperative Payoff & 3-Pillar Recap
    # -----------------------------------------------------------------------
    def act5_cooperative_payoff_and_recap(self):
        self.next_section("Act 5 - Payoff and Recap")

        header = make_header("ACT 5", "Cooperative Driving Payoff & Summary")
        road, y_l2, y_l1 = make_road(y_center=-0.20, length=12.4, lane_height=1.22)

        haz = make_hazard(np.array([5.05, y_l1, 0.0]), scale_val=1.02)
        truck = make_truck(width=2.05, height=0.70).move_to(np.array([1.95, y_l1, 0.0]))
        v0 = make_car("V0", color=SECONDARY, width=1.10, height=0.52, font_size=17).move_to(np.array([2.75, y_l2, 0.0]))
        v1 = make_car("V1", color=PRIMARY, width=1.10, height=0.52, font_size=17).move_to(np.array([-1.55, y_l1, 0.0]))
        v2 = make_car("V2", color=ACCENT, width=1.10, height=0.52, font_size=17).move_to(np.array([-3.25, y_l2, 0.0]))
        v3 = make_car("V3", color=PRIMARY, width=1.10, height=0.52, font_size=17).move_to(np.array([-4.75, y_l1, 0.0]))

        cap1 = make_caption("Putting it together: Groupcast hazard alert + Unicast gap coordination.")
        self.play(
            FadeIn(header),
            Create(road),
            LaggedStart(FadeIn(v3), FadeIn(v2), FadeIn(v1), FadeIn(truck), FadeIn(v0), GrowFromCenter(haz), lag_ratio=0.12),
            Write(cap1),
            run_time=1.3,
        )

        # Groupcast wave from V0 -> green ACK badges on V1, V2, V3
        wave_group = make_rf_waves(
            v0.get_left() + LEFT * 0.06,
            angle=PI,
            spread=PI * 0.65,
            color=PRIMARY,
            radii=(0.30, 0.56, 0.82),
        )
        ack1 = make_pill("ACK", fill_color=SECONDARY, stroke_color=WHITE, text_color=BLACK, font_size=12, pad_x=0.08, pad_y=0.03, stroke_width=1.0, weight=BOLD).next_to(v1, DOWN, buff=0.10)
        ack2 = make_pill("ACK", fill_color=SECONDARY, stroke_color=WHITE, text_color=BLACK, font_size=12, pad_x=0.08, pad_y=0.03, stroke_width=1.0, weight=BOLD).next_to(v2, UP, buff=0.10)
        ack3 = make_pill("ACK", fill_color=SECONDARY, stroke_color=WHITE, text_color=BLACK, font_size=12, pad_x=0.08, pad_y=0.03, stroke_width=1.0, weight=BOLD).next_to(v3, DOWN, buff=0.10)

        self.play(Create(wave_group), run_time=0.6)
        self.play(FadeIn(ack1), FadeIn(ack2), FadeIn(ack3), FadeOut(wave_group), run_time=0.65)
        self.wait(0.4)

        # Brief Unicast link between V1 and V2
        uni_link = DoubleArrow(
            v1.get_left() + UP * 0.14,
            v2.get_right() + DOWN * 0.10,
            buff=0.05,
            color=ACCENT,
            stroke_width=3.2,
            tip_length=0.16,
        )
        self.play(Create(uni_link), run_time=0.55)
        self.wait(0.35)
        self.play(FadeOut(uni_link), FadeOut(ack1), FadeOut(ack2), FadeOut(ack3), run_time=0.4)

        # Synchronized smooth lane-change trajectories (final order in Lane 2: V3 < V2 < V1 < V0)
        p_v1 = CubicBezier(
            v1.get_center(),
            np.array([-0.25, y_l1, 0.0]),
            np.array([-0.05, y_l2, 0.0]),
            np.array([1.25, y_l2, 0.0]),
        )
        p_v3 = CubicBezier(
            v3.get_center(),
            np.array([-4.35, y_l1, 0.0]),
            np.array([-4.25, y_l2, 0.0]),
            np.array([-3.75, y_l2, 0.0]),
        )
        t_v1 = DashedVMobject(p_v1.copy().set_stroke(SECONDARY, 2.5), num_dashes=20)
        t_v3 = DashedVMobject(p_v3.copy().set_stroke(SECONDARY, 2.5), num_dashes=14)

        banner = make_pill(
            "Zero-Collision Cooperative Maneuver Achieved",
            fill_color="#1D3320",
            stroke_color=SECONDARY,
            text_color=SECONDARY,
            font_size=23,
            pad_x=0.34,
            pad_y=0.14,
            weight=BOLD,
        ).move_to(np.array([0.0, 1.92, 0.0]))

        cap2 = make_caption("Every vehicle smoothly merges into Lane 2 with safe spacing well before the hazard.")
        self.play(Create(t_v1), Create(t_v3), ReplacementTransform(cap1, cap2), run_time=0.6)
        self.play(
            v0.animate.move_to(np.array([4.95, y_l2, 0.0])),
            MoveAlongPath(v1, p_v1),
            v2.animate.move_to(np.array([-1.45, y_l2, 0.0])),
            MoveAlongPath(v3, p_v3),
            run_time=2.5,
            rate_func=smooth,
        )
        self.play(FadeOut(t_v1), FadeOut(t_v3), FadeIn(banner, shift=DOWN * 0.15), run_time=0.7)
        self.play(Indicate(banner, color=ACCENT, scale_factor=1.05), run_time=0.7)
        self.wait(1.3)

        # ---- 3-Pillar Recap Cards ----
        self.play(FadeOut(road), FadeOut(haz), FadeOut(truck), FadeOut(v0), FadeOut(v1), FadeOut(v2), FadeOut(v3), FadeOut(banner), run_time=0.6)

        def make_pillar_card(x_pos, accent_color, title_str, bullets):
            w, h = 3.95, 3.85
            box = RoundedRectangle(
                width=w,
                height=h,
                corner_radius=0.16,
                fill_color=PANEL_FILL,
                fill_opacity=1.0,
                stroke_color=accent_color,
                stroke_width=2.6,
            ).move_to(np.array([x_pos, -0.08, 0.0]))
            top_bar = Rectangle(
                width=w - 0.50,
                height=0.08,
                fill_color=accent_color,
                fill_opacity=1.0,
                stroke_width=0,
            ).move_to(np.array([x_pos, -0.08 + h / 2 - 0.24, 0.0]))
            t = Text(title_str, font_size=24, color=accent_color, weight=BOLD)
            clamp_width(t, w - 0.45)
            t.move_to(np.array([x_pos, 1.15, 0.0]))
            div = Line(
                np.array([x_pos - w / 2 + 0.30, 0.72, 0.0]),
                np.array([x_pos + w / 2 - 0.30, 0.72, 0.0]),
                color=DIVIDER_COLOR,
                stroke_width=1.4,
            )
            blist = make_bullet_list(bullets, font_size=18, color=GREY_A, buff=0.26, max_width=w - 0.52)
            blist.move_to(np.array([x_pos, -0.52, 0.0]))
            return VGroup(box, top_bar, t, div, blist)

        pillar1 = make_pillar_card(
            -4.26,
            PRIMARY,
            "1. Direct PC5",
            [
                "- Direct V2V sidelink",
                "- < 10 ms air latency",
                "- Works out of coverage",
                "- Shared CPM vision",
            ],
        )
        pillar2 = make_pillar_card(
            0.0,
            ACCENT,
            "2. Cast Modes",
            [
                "- Unicast (1-to-1 link)",
                "- PC5-RRC negotiation",
                "- Groupcast (1-to-N)",
                "- Platoon & zone sync",
            ],
        )
        pillar3 = make_pillar_card(
            4.26,
            SECONDARY,
            "3. PSFCH HARQ",
            [
                "- 2-stage SCI (1 & 2)",
                "- ACK/NACK & NACK-only",
                "- RV1 retx + combining",
                "- >99.99% reliability",
            ],
        )

        cap3 = make_caption("5G NR V2X Sidelink: Ultra-reliable direct cooperation for automated driving.", color=WHITE)
        self.play(
            LaggedStart(
                FadeIn(pillar1, shift=UP * 0.25),
                FadeIn(pillar2, shift=UP * 0.25),
                FadeIn(pillar3, shift=UP * 0.25),
                lag_ratio=0.25,
            ),
            ReplacementTransform(cap2, cap3),
            run_time=1.4,
        )
        self.wait(2.8)
        self.clear_all(run_time=0.8)
