import { Audio } from "@remotion/media";
import { loadFont } from "@remotion/fonts";
import React from "react";
import { AbsoluteFill, Easing, Freeze, interpolate, OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import { rng } from "../../lib/loop";
import glyphs from "./glyphs.json";

/**
 * Revelion 2027 · Balkanik (client footage, 3 takes cut into one plate).
 *
 * Layers, back to front:
 *   plate (dimmed)  →  "behind her" graphics  →  her cut-out (alpha WebM)  →  graphics in front of her  →  screen texts
 * The plate and the matte come from scripts in the scratchpad: segments in SEG, RVM matting at 30 fps.
 * Layout rules from the brief: nothing in the bottom quarter (y > 1440), nothing on the right edge (x > 1010),
 * never over her face (x 430–660, y 460–780 on the tripod takes).
 */
export const FPS = 30;
const PLATE_FRAMES = 594;
export const FRAMES = PLATE_FRAMES + 24; // short freeze on the last frame so the end card reads

// Luxury type system: Bodoni Moda (high-contrast didone) for display, its italic for the sign-off,
// Montserrat with wide tracking for small text and subtitles. All SIL OFL, vendored in public/fonts.
const DISPLAY = "Bodoni Moda";
const LABEL = "Montserrat";
loadFont({ family: DISPLAY, url: staticFile("fonts/BodoniModa.ttf"), weight: "400 900" });
loadFont({ family: DISPLAY, url: staticFile("fonts/BodoniModa-Italic.ttf"), weight: "400 900", style: "italic" });
loadFont({ family: LABEL, url: staticFile("fonts/Montserrat.ttf"), weight: "100 900" });
const opsz = (n: number) => `"opsz" ${n}`;

const GOLD = "#f5c84c";
const GOLD_HI = "#fff1c2";
const GOLD_GRAD = "linear-gradient(180deg, #fff6d8 0%, #f9dc84 30%, #d9a63c 58%, #f7d888 78%, #a8741f 100%)";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);
const back = Easing.bezier(0.34, 1.56, 0.64, 1);
const ramp = (t: number, a: number, b: number, ease = easeOut) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: ease });
/** 0→1 in, hold, 1→0 out. */
const life = (t: number, a: number, b: number, fin = 0.25, fout = 0.2) => ramp(t, a, a + fin) * (1 - ramp(t, b - fout, b, Easing.in(Easing.quad)));

// segment starts on the plate (frames) — every one is a cut
const CUTS = [58, 110, 137, 225, 342, 435, 482, 522];
const SEG = [0, ...CUTS, PLATE_FRAMES];

type W = { w: string; s: number; gold?: boolean };
/** Her words on the output timeline (source timings mapped through the cut list). */
const CHUNKS: W[][] = [
  [{ w: "Stai,", s: 0.08 }, { w: "tu", s: 0.38 }],
  [{ w: "încă", s: 0.56 }, { w: "nu", s: 0.72 }, { w: "știi", s: 0.82 }],
  [{ w: "ce", s: 0.98 }, { w: "să", s: 1.08 }, { w: "faci", s: 1.24 }],
  [{ w: "de", s: 1.4 }, { w: "Revelion?", s: 1.5, gold: true }],
  [{ w: "Avem", s: 1.97 }, { w: "artiști", s: 2.53, gold: true }],
  [{ w: "surpriză,", s: 2.81, gold: true }],
  [{ w: "bufet", s: 3.73, gold: true }, { w: "suedez,", s: 4.11, gold: true }],
  [{ w: "cel", s: 4.65 }, { w: "mai", s: 4.83 }, { w: "important,", s: 5.03 }],
  [{ w: "open", s: 5.53, gold: true }, { w: "bar", s: 5.91, gold: true }],
  [{ w: "toată", s: 6.23 }, { w: "noaptea,", s: 6.79 }],
  [{ w: "dar", s: 7.54 }, { w: "și", s: 7.84 }, { w: "mai", s: 8.24 }],
  [{ w: "important", s: 8.36 }, { w: "decât", s: 8.8 }, { w: "atât,", s: 9.18 }],
  [{ w: "o", s: 9.42 }, { w: "atmosferă", s: 9.62, gold: true }],
  [{ w: "pe", s: 10.12 }, { w: "care", s: 10.26 }, { w: "nu", s: 10.4 }, { w: "o", s: 10.54 }],
  [{ w: "veți", s: 10.64 }, { w: "uita", s: 10.76 }, { w: "niciodată.", s: 10.96, gold: true }],
  [{ w: "Și", s: 11.44 }, { w: "acum", s: 11.58 }],
  [{ w: "ce", s: 11.88 }, { w: "vă", s: 12.0 }, { w: "interesează", s: 12.26 }],
  [{ w: "pe", s: 12.84 }, { w: "toți?", s: 13.06 }],
  [{ w: "Bineînțeles,", s: 13.5 }],
  [{ w: "prețul:", s: 13.98, gold: true }],
  [{ w: "499", s: 14.58, gold: true }],
  [{ w: "Vă", s: 16.11 }, { w: "așteptăm", s: 16.43 }],
  [{ w: "cu", s: 16.81 }, { w: "drag", s: 16.93, gold: true }, { w: "pe", s: 17.07 }, { w: "toți!", s: 17.31 }],
];
const CHUNK_END = [0.56, 0.98, 1.4, 1.86, 2.81, 3.62, 4.56, 5.5, 6.2, 7.47, 8.36, 9.4, 10.1, 10.64, 11.39, 11.86, 12.82, 13.42, 13.96, 14.42, 16.0, 16.8, 17.38];

/* ------------------------------------------------------------------ helpers */

const GoldText: React.FC<{ children: React.ReactNode; size: number; font?: string; weight?: number; spacing?: string; style?: React.CSSProperties }> = ({
  children,
  size,
  font = DISPLAY,
  weight = 700,
  spacing = "0.04em",
  style,
}) => (
  <div
    style={{
      fontFamily: font,
      fontWeight: weight,
      fontVariationSettings: opsz(size >= 150 ? 72 : 11),
      fontSize: size,
      letterSpacing: spacing,
      lineHeight: 1.02,
      textTransform: "uppercase",
      background: GOLD_GRAD,
      WebkitBackgroundClip: "text",
      backgroundClip: "text",
      color: "transparent",
      filter: "drop-shadow(0 4px 0 rgba(40,20,0,0.85)) drop-shadow(0 10px 22px rgba(0,0,0,0.75))",
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {children}
  </div>
);

const Emoji: React.FC<{ e: string; size: number }> = ({ e, size }) => (
  <span style={{ fontSize: size, lineHeight: 1, filter: "drop-shadow(0 6px 14px rgba(0,0,0,0.6))" }}>{e}</span>
);

/** Four-point glint. */
const Glint: React.FC<{ x: number; y: number; s: number; o: number; rot?: number }> = ({ x, y, s, o, rot = 0 }) => (
  <svg width={s} height={s} viewBox="-10 -10 20 20" style={{ position: "absolute", left: x - s / 2, top: y - s / 2, opacity: o, rotate: `${rot}deg`, overflow: "visible" }}>
    <path d="M0,-10 C1,-2 2,-1 10,0 C2,1 1,2 0,10 C-1,2 -2,1 -10,0 C-2,-1 -1,-2 0,-10Z" fill="#fff6dc" />
    <circle r={2.4} fill="#fff" />
    <circle r={6} fill={GOLD} opacity={0.25} />
  </svg>
);

/* ------------------------------------------------------------------ world */

const zoomAt = (f: number) => {
  const t = f / FPS;
  const seg = Math.max(0, SEG.filter((s) => s <= f).length - 1);
  if (f >= 522) return 1.0 + 0.1 * ramp(f, 522, FRAMES, Easing.inOut(Easing.sin)); // slow-motion push-in
  const jump = seg % 2 === 1 ? 0.06 : 0; // alternate framing hides the jump cuts
  return 1.0 + 0.03 * (t / 17.4) + jump;
};

const Plate: React.FC<{ f: number }> = ({ f }) => {
  const intro = 1 - ramp(f, 50, 70);
  const bright = 0.58 - 0.1 * intro;
  return (
    <AbsoluteFill>
      <Freeze frame={PLATE_FRAMES - 1} active={f >= PLATE_FRAMES}>
        <OffthreadVideo
        src={staticFile("footage/rev27/base.mp4")}
        volume={(fr) => (fr >= 520 ? 0 : 1)}
        style={{ width: "100%", height: "100%", filter: `brightness(${bright}) saturate(0.78) contrast(1.06) sepia(0.12)` }}
        />
      </Freeze>
    </AbsoluteFill>
  );
};

const Cutout: React.FC<{ f: number }> = ({ f }) => (
  <AbsoluteFill>
    <Freeze frame={PLATE_FRAMES - 1} active={f >= PLATE_FRAMES}>
      <OffthreadVideo src={staticFile("footage/rev27/fg.webm")} transparent muted style={{ width: "100%", height: "100%" }} />
    </Freeze>
  </AbsoluteFill>
);

/* --- 2026 → 2027, Cinzel digits laid out exactly like glyphs.json (sampled offline with the same font) */
const G = glyphs as { size: number; base: number; xs: number[]; p6: number[][]; p7: number[][]; b6: number[]; b7: number[] };
const T_SHATTER = 1.42;
const T_FORM = 2.05;
const SHARDS = (() => {
  const r = rng(26);
  const cx = (G.b6[0] + G.b6[2]) / 2;
  const cy = (G.b6[1] + G.b6[3]) / 2;
  return G.p6.map((p, i) => {
    const q = G.p7[i];
    const a = Math.atan2(p[1] - cy, p[0] - cx) + (r() - 0.5) * 1.2;
    const d = 60 + r() * 170;
    return { p, q, ex: p[0] + Math.cos(a) * d - 40 * r(), ey: p[1] + Math.sin(a) * d - 60 * r(), s: 4 + r() * 6, delay: r() * 0.12, tw: r() * 6 };
  });
})();

const Year: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  // where the year sits after the intro: same place, a little smaller, part of the permanent backdrop
  const settle = ramp(t, 2.4, 3.2, easeInOut);
  const op = 0.95 - 0.55 * settle;
  const shine = interpolate(t, [0.55, 1.25], [-0.3, 1.3], clamp);
  const shine2 = interpolate(t, [2.1, 2.7], [-0.3, 1.3], clamp);
  const sweep = t < 1.6 ? shine : shine2;
  const sixK = 1 - ramp(t, T_SHATTER, T_SHATTER + 0.14);
  const sevenK = ramp(t, T_FORM, T_FORM + 0.25);
  const digit = (ch: string, i: number, k: number, extra?: React.CSSProperties) => {
    const a = ramp(t, 0.02 + i * 0.07, 0.62 + i * 0.07);
    return (
      <text
        key={ch + i}
        x={G.xs[i]}
        y={G.base}
        style={{
          fontFamily: DISPLAY,
          fontWeight: 600,
          fontVariationSettings: opsz(96),
          fontSize: G.size,
          opacity: a * k,
          transformBox: "fill-box",
          transformOrigin: "50% 50%",
          transform: `perspective(800px) translateZ(${(1 - a) * 380}px) rotateX(${(1 - a) * 55}deg)`,
          filter: `blur(${(1 - a) * 18}px)`,
          ...extra,
        }}
      >
        {ch}
      </text>
    );
  };
  const digits = (fill: string, withSix: boolean) => (
    <g fill={fill}>
      {digit("2", 0, 1)}
      {digit("0", 1, 1)}
      {digit("2", 2, 1)}
      {withSix && digit("6", 3, sixK, { filter: `blur(${(1 - sixK) * 10}px)` })}
      {digit("7", 3, sevenK, { filter: `blur(${(1 - sevenK) * 12}px)`, transform: `scale(${1.25 - 0.25 * sevenK})` })}
    </g>
  );
  const shatterT = t - T_SHATTER;
  const showShards = shatterT > 0 && t < T_FORM + 0.4;
  return (
    <AbsoluteFill style={{ opacity: op }}>
      <svg width={1080} height={1920} style={{ position: "absolute", overflow: "visible" }}>
        <defs>
          <linearGradient id="yg" x1="0" y1={G.base - G.size * 0.75} x2="0" y2={G.base} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#fff6d8" />
            <stop offset="0.35" stopColor="#f6d27a" />
            <stop offset="0.62" stopColor="#c8922e" />
            <stop offset="0.82" stopColor="#f3d07c" />
            <stop offset="1" stopColor="#9a6a1c" />
          </linearGradient>
          <linearGradient id="ys" x1="0" y1="0" x2="1080" y2="300" gradientUnits="userSpaceOnUse">
            <stop offset={Math.max(0, sweep - 0.12)} stopColor="#fff" stopOpacity={0} />
            <stop offset={Math.min(1, Math.max(0, sweep))} stopColor="#fff" stopOpacity={0.95} />
            <stop offset={Math.min(1, sweep + 0.12)} stopColor="#fff" stopOpacity={0} />
          </linearGradient>
          <filter id="yglow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="14" result="b" />
            <feColorMatrix in="b" type="matrix" values="1 0 0 0 0.3  0 0.8 0 0 0.2  0 0 0.3 0 0  0 0 0 0.9 0" />
          </filter>
        </defs>
        <g filter="url(#yglow)">{digits("#f5c84c", true)}</g>
        {digits("url(#yg)", true)}
        <g style={{ mixBlendMode: "screen" }}>{digits("url(#ys)", true)}</g>
      </svg>
      {showShards &&
        SHARDS.map((s, i) => {
          const u = shatterT - s.delay;
          if (u < 0) return null;
          const out = ramp(u, 0, 0.32);
          const back_ = ramp(t, T_SHATTER + 0.3 + s.delay, T_FORM + 0.1, easeInOut);
          const x0 = s.p[0] + (s.ex - s.p[0]) * out;
          const y0 = s.p[1] + (s.ey - s.p[1]) * out + 40 * out * out;
          const x = x0 + (s.q[0] - x0) * back_;
          const y = y0 + (s.q[1] - y0) * back_;
          const fade = 1 - ramp(t, T_FORM + 0.12, T_FORM + 0.38);
          const tw = 0.6 + 0.4 * Math.sin(f * 0.9 + s.tw);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: x - s.s / 2,
                top: y - s.s / 2,
                width: s.s,
                height: s.s,
                borderRadius: "50%",
                background: i % 5 === 0 ? "#fff" : GOLD_HI,
                boxShadow: `0 0 ${s.s * 2}px ${GOLD}`,
                opacity: fade * tw,
              }}
            />
          );
        })}
    </AbsoluteFill>
  );
};

/** "REVELION" above and "BALKANIK" below the year: the permanent backdrop from the first cut on. */
const Backdrop: React.FC<{ t: number }> = ({ t }) => {
  const line = (text: string, y: number, start: number) => (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center" }}>
      {text.split("").map((c, i) => {
        const k = ramp(t, start + i * 0.035, start + 0.45 + i * 0.035);
        return (
          <span
            key={i}
            style={{
              fontFamily: DISPLAY,
              fontWeight: 500,
              fontVariationSettings: opsz(72),
              fontSize: 108,
              letterSpacing: "0.2em",
              background: GOLD_GRAD,
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              color: "transparent",
              opacity: k,
              filter: `blur(${(1 - k) * 10}px)`,
              display: "inline-block",
              translate: `0 ${(1 - k) * 30}px`,
            }}
          >
            {c}
          </span>
        );
      })}
    </div>
  );
  return (
    <AbsoluteFill style={{ opacity: 0.42, filter: "drop-shadow(0 0 18px rgba(245,200,76,0.35))" }}>
      {line("REVELION", 318, 2.35)}
      {line("BALKANIK", 812, 2.55)}
    </AbsoluteFill>
  );
};

/** Slow glitter over the backdrop (always on). */
const GLITTER = (() => {
  const r = rng(77);
  return new Array(70).fill(0).map(() => ({ x: 40 + r() * 1000, y: 300 + r() * 680, s: 10 + r() * 22, ph: r() * 6.28, sp: 0.6 + r() * 1.4, rot: r() * 45 }));
})();
const Glitter: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    {GLITTER.map((g, i) => {
      const o = Math.max(0, Math.sin(t * g.sp * 2.2 + g.ph)) ** 3;
      const start = ramp(t, 0.1 + (i % 10) * 0.05, 0.6 + (i % 10) * 0.05);
      return <Glint key={i} x={g.x} y={g.y - t * 6} s={g.s} o={o * start * 0.9} rot={g.rot + t * 20} />;
    })}
  </AbsoluteFill>
);

/* --- fireworks behind her */
type Burst = { t: number; x: number; y: number; n: number; v: number; seed: number };
const BURSTS: Burst[] = [
  { t: 1.93, x: 540, y: 300, n: 70, v: 620, seed: 1 },
  { t: 2.1, x: 200, y: 420, n: 56, v: 480, seed: 2 },
  { t: 2.28, x: 880, y: 380, n: 56, v: 480, seed: 3 },
  { t: 2.55, x: 330, y: 230, n: 48, v: 420, seed: 4 },
  { t: 2.8, x: 760, y: 250, n: 48, v: 420, seed: 5 },
  { t: 9.72, x: 220, y: 380, n: 40, v: 380, seed: 6 },
  { t: 9.9, x: 860, y: 340, n: 40, v: 380, seed: 7 },
  { t: 16.12, x: 540, y: 330, n: 70, v: 640, seed: 8 },
  { t: 16.35, x: 200, y: 480, n: 52, v: 460, seed: 9 },
  { t: 16.55, x: 880, y: 430, n: 52, v: 460, seed: 10 },
  { t: 17.6, x: 300, y: 300, n: 44, v: 400, seed: 11 },
  { t: 17.95, x: 800, y: 280, n: 44, v: 400, seed: 12 },
];
const BURST_P = BURSTS.map((b) => {
  const r = rng(b.seed * 97);
  return new Array(b.n).fill(0).map((_, j) => ({ a: (j / b.n) * Math.PI * 2 + (r() - 0.5) * 0.15, v: b.v * (0.75 + r() * 0.35), tw: r() * 6, white: r() > 0.75 }));
});
const Fireworks: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    {BURSTS.map((b, bi) => {
      const u = t - b.t;
      if (u < 0 || u > 1.6) return null;
      const k = 2.4; // air drag
      const dist = (1 - Math.exp(-k * u)) / k;
      const speed = Math.exp(-k * u);
      const g = 0.5 * 260 * u * u;
      const fade = 1 - ramp(u, 0.7, 1.6, Easing.in(Easing.quad));
      return (
        <React.Fragment key={bi}>
          <div style={{ position: "absolute", left: b.x - 160, top: b.y - 160, width: 320, height: 320, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,240,200,0.9), rgba(245,200,76,0.35) 35%, rgba(245,200,76,0) 70%)", opacity: 1 - ramp(u, 0, 0.35) }} />
          {BURST_P[bi].map((p, j) => {
            const x = b.x + Math.cos(p.a) * p.v * dist;
            const y = b.y + Math.sin(p.a) * p.v * dist + g;
            const vx = Math.cos(p.a) * p.v * speed;
            const vy = Math.sin(p.a) * p.v * speed + 260 * u;
            const len = Math.min(70, 6 + Math.hypot(vx, vy) * 0.09);
            const tw = u > 0.6 ? 0.5 + 0.5 * Math.sin(u * 40 + p.tw) : 1;
            return (
              <div
                key={j}
                style={{
                  position: "absolute",
                  left: x - len,
                  top: y - 2,
                  width: len,
                  height: 5,
                  borderRadius: 3,
                  transformOrigin: "100% 50%",
                  rotate: `${Math.atan2(vy, vx)}rad`,
                  background: `linear-gradient(90deg, rgba(245,200,76,0), ${p.white ? "#ffffff" : GOLD_HI})`,
                  boxShadow: `0 0 12px ${GOLD}, 0 0 4px #fff`,
                  opacity: fade * tw,
                }}
              />
            );
          })}
        </React.Fragment>
      );
    })}
  </AbsoluteFill>
);

/* --- "ARTIȘTI SURPRIZĂ": gold mystery silhouette out of smoke and stage light, above her raised hand */
const MysteryArtist: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const a = 2.45;
  const b = 3.66;
  const L = life(t, a, b, 0.35, 0.22);
  if (L <= 0) return null;
  const k = ramp(t, a, a + 0.45);
  const cx = 830;
  const cy = 560;
  const r = rng(5);
  const smoke = new Array(7).fill(0).map(() => ({ x: (r() - 0.5) * 260, y: 60 + r() * 120, s: 160 + r() * 140, v: (r() - 0.5) * 40 }));
  return (
    <AbsoluteFill style={{ opacity: L }}>
      <div style={{ position: "absolute", left: cx - 230, top: cy - 230, width: 460, height: 460, borderRadius: "50%", background: "radial-gradient(circle, rgba(0,0,0,0.55), rgba(0,0,0,0) 70%)" }} />
      {/* two stage beams converging on the silhouette */}
      {[-1, 1].map((side) => (
        <div
          key={side}
          style={{
            position: "absolute",
            left: cx - 120 + side * 110,
            top: cy - 520,
            width: 240,
            height: 640,
            background: "linear-gradient(180deg, rgba(255,236,180,0.5), rgba(245,200,76,0.1) 75%, rgba(245,200,76,0))",
            clipPath: "polygon(42% 0, 58% 0, 100% 100%, 0 100%)",
            transformOrigin: "50% 0",
            rotate: `${side * -16 + Math.sin(f * 0.15 + side) * 3}deg`,
            filter: "blur(6px)",
            opacity: k,
          }}
        />
      ))}
      {smoke.map((s, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: cx + s.x + s.v * (t - a) - s.s / 2,
            top: cy + s.y - (t - a) * 30 - s.s / 2,
            width: s.s,
            height: s.s * 0.6,
            borderRadius: "50%",
            background: "radial-gradient(ellipse, rgba(230,215,190,0.45), rgba(230,215,190,0) 70%)",
            filter: "blur(10px)",
            opacity: 0.8 - 0.4 * k,
          }}
        />
      ))}
      <svg
        width={300}
        height={330}
        viewBox="0 0 300 330"
        style={{ position: "absolute", left: cx - 150, top: cy - 190, filter: `blur(${(1 - k) * 14}px) drop-shadow(0 0 24px rgba(245,200,76,0.7))`, opacity: k, scale: `${0.85 + 0.15 * k}` }}
      >
        <defs>
          <linearGradient id="sil" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff3c8" />
            <stop offset="0.45" stopColor="#e2b04a" />
            <stop offset="1" stopColor="#8a5c16" stopOpacity="0.15" />
          </linearGradient>
        </defs>
        <ellipse cx="150" cy="96" rx="64" ry="76" fill="url(#sil)" />
        <path d="M122,160 L178,160 L182,196 L118,196 Z" fill="url(#sil)" />
        <path d="M6,330 C8,246 56,206 150,196 C244,206 292,246 294,330 Z" fill="url(#sil)" />
        <text x="150" y="140" textAnchor="middle" style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 128, fontVariationSettings: opsz(60) }} fill="#1a1208" opacity={0.9} transform={`rotate(${Math.sin(f * 0.25) * 6} 150 100)`}>
          ?
        </text>
      </svg>
      <div style={{ position: "absolute", right: 70, top: cy + 268, textAlign: "right", scale: `${interpolate(ramp(t, a + 0.08, a + 0.4, back), [0, 1], [0.6, 1])}`, transformOrigin: "100% 0" }}>
        <GoldText size={70}>Artiști</GoldText>
        <div style={{ display: "flex", alignItems: "center", gap: 12, justifyContent: "flex-end" }}>
          <GoldText size={70}>surpriză</GoldText>
          <Emoji e="🤫" size={62} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** A label that pops where she gestures. */
const HandLabel: React.FC<{ t: number; a: number; b: number; x: number; y: number; align: "left" | "right"; icon: string; big: string; small?: string }> = ({ t, a, b, x, y, align, icon, big, small }) => {
  const L = life(t, a, b, 0.2, 0.2);
  if (L <= 0) return null;
  const pop = interpolate(ramp(t, a, a + 0.34, back), [0, 1], [0.55, 1]);
  const sh = ramp(t, a + 0.1, a + 0.6);
  return (
    <div
      style={{
        position: "absolute",
        top: y,
        ...(align === "left" ? { left: x } : { right: 1080 - x }),
        textAlign: align,
        opacity: L,
        scale: `${pop}`,
        transformOrigin: align === "left" ? "0 100%" : "100% 100%",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14, justifyContent: align === "left" ? "flex-start" : "flex-end" }}>
        {align === "left" && <Emoji e={icon} size={70} />}
        <GoldText size={86} style={{ backgroundSize: "100% 100%", backgroundImage: `linear-gradient(100deg, rgba(255,255,255,0) ${sh * 140 - 30}%, rgba(255,255,255,0.9) ${sh * 140 - 15}%, rgba(255,255,255,0) ${sh * 140}%), ${GOLD_GRAD}` }}>
          {big}
        </GoldText>
        {align === "right" && <Emoji e={icon} size={70} />}
      </div>
      {small && (
        <div style={{ fontFamily: LABEL, fontWeight: 600, fontSize: 34, letterSpacing: "0.34em", color: "#fff", textTransform: "uppercase", textShadow: "0 2px 4px rgba(0,0,0,0.9), 0 6px 18px rgba(0,0,0,0.8)", marginTop: 10 }}>{small}</div>
      )}
    </div>
  );
};

/** Two champagne flutes that clink above her left palm, gold bubbles rising. */
const BUBBLES = (() => {
  const r = rng(44);
  return new Array(26).fill(0).map(() => ({ x: (r() - 0.5) * 70, s: 4 + r() * 8, sp: 70 + r() * 120, ph: r() }));
})();
const Flute: React.FC<{ id: string }> = ({ id }) => (
  <svg width={90} height={250} viewBox="0 0 90 250" style={{ overflow: "visible" }}>
    <defs>
      <linearGradient id={`liq${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff3c8" />
        <stop offset="1" stopColor="#e0a93c" />
      </linearGradient>
    </defs>
    <path d="M27,2 L63,2 C66,60 62,118 45,146 C28,118 24,60 27,2 Z" fill="rgba(255,250,235,0.14)" stroke="#f9dc84" strokeWidth="3.5" />
    <path d="M29,30 L61,30 C63,72 59,118 45,140 C31,118 27,72 29,30 Z" fill={`url(#liq${id})`} opacity={0.92} />
    <path d="M45,146 L45,226" stroke="#f9dc84" strokeWidth="4" />
    <path d="M18,236 C26,224 64,224 72,236 Z" fill="#f9dc84" />
    <path d="M33,8 C31,50 33,90 39,118" stroke="#fff" strokeWidth="3" opacity={0.6} fill="none" />
  </svg>
);
const Champagne: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const a = 5.35;
  const b = 7.45;
  const L = life(t, a, b, 0.25, 0.25);
  if (L <= 0) return null;
  const clinkT = 5.9; // on "bar"
  const meet = ramp(t, a, clinkT, easeInOut);
  const bounce = t > clinkT ? Math.exp(-(t - clinkT) * 6) * Math.sin((t - clinkT) * 30) * 0.25 : 0;
  const gap = 120 * (1 - meet) + 6 - 18 * bounce;
  const tilt = 8 + 14 * meet;
  const cx = 205;
  const cy = 610;
  const spark = t > clinkT ? 1 - ramp(t, clinkT, clinkT + 0.45) : 0;
  return (
    <AbsoluteFill style={{ opacity: L }}>
      <div style={{ position: "absolute", left: cx - 45 - gap / 2 - 50, top: cy, rotate: `${tilt}deg`, transformOrigin: "50% 100%", filter: "drop-shadow(0 0 16px rgba(245,200,76,0.55))" }}>
        <Flute id="a" />
      </div>
      <div style={{ position: "absolute", left: cx - 45 + gap / 2 + 50, top: cy, rotate: `${-tilt}deg`, transformOrigin: "50% 100%", filter: "drop-shadow(0 0 16px rgba(245,200,76,0.55))" }}>
        <Flute id="b" />
      </div>
      {spark > 0 && (
        <>
          <Glint x={cx} y={cy + 18} s={150 * (0.6 + 0.4 * spark)} o={spark} rot={f * 6} />
          {new Array(10).fill(0).map((_, i) => {
            const an = (i / 10) * Math.PI * 2;
            const d = 30 + 110 * (1 - spark);
            return <Glint key={i} x={cx + Math.cos(an) * d} y={cy + 18 + Math.sin(an) * d} s={26} o={spark} />;
          })}
        </>
      )}
      {BUBBLES.map((bb, i) => {
        const u = ((t - a) * bb.sp) / 260 + bb.ph;
        const ph = u - Math.floor(u);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: cx + bb.x - bb.s / 2,
              top: cy + 40 - ph * 260,
              width: bb.s,
              height: bb.s,
              borderRadius: "50%",
              border: `2px solid ${GOLD_HI}`,
              background: "rgba(245,200,76,0.35)",
              opacity: Math.sin(ph * Math.PI) * 0.9,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ screen layer */

const TopText: React.FC<{ t: number; a: number; b: number; children: React.ReactNode; y?: number }> = ({ t, a, b, children, y = 170 }) => {
  const L = life(t, a, b, 0.2, 0.18);
  if (L <= 0) return null;
  const k = ramp(t, a, a + 0.4, back);
  return (
    <AbsoluteFill style={{ top: y, alignItems: "center", opacity: L }}>
      <div style={{ scale: `${0.7 + 0.3 * k}`, translate: `0 ${(1 - k) * -30}px`, display: "flex", alignItems: "center", gap: 16 }}>{children}</div>
    </AbsoluteFill>
  );
};

/** Balkanik logo, redrawn as vector from the club poster: ring with a gap, crown, serif B, name. */
const Logo: React.FC<{ k: number; size: number; sparks?: number; f: number }> = ({ k, size, sparks = 0, f }) => {
  const ring = ramp(k, 0, 0.7, easeInOut);
  const crown = ramp(k, 0.35, 0.8, back);
  const letter = ramp(k, 0.25, 0.75);
  const name = ramp(k, 0.55, 1);
  const C = 2 * Math.PI * 118;
  return (
    <div style={{ position: "relative", width: size, height: size * 1.2 }}>
      {sparks > 0 &&
        new Array(16).fill(0).map((_, i) => {
          const an = (i / 16) * 360 + f * 0.6;
          const len = 60 + 50 * Math.abs(Math.sin(i * 1.7 + f * 0.2));
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: size / 2,
                top: size * 0.45,
                width: len * (size / 300),
                height: 3,
                transformOrigin: "0 50%",
                rotate: `${an}deg`,
                translate: `${(size / 300) * 150}px 0`,
                background: `linear-gradient(90deg, ${GOLD_HI}, rgba(245,200,76,0))`,
                opacity: sparks * (0.5 + 0.5 * Math.sin(i * 2.3 + f * 0.5)),
              }}
            />
          );
        })}
      <svg width={size} height={size * 1.2} viewBox="0 0 300 360" style={{ position: "absolute", overflow: "visible", filter: "drop-shadow(0 0 14px rgba(245,200,76,0.55)) drop-shadow(0 6px 10px rgba(0,0,0,0.7))" }}>
        <defs>
          <linearGradient id="lg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff3c8" />
            <stop offset="0.5" stopColor="#e6b552" />
            <stop offset="1" stopColor="#a8741f" />
          </linearGradient>
        </defs>
        <circle cx="150" cy="150" r="118" fill="rgba(10,6,2,0.55)" opacity={ring} />
        <circle cx="150" cy="150" r="118" fill="none" stroke="url(#lg)" strokeWidth="6" strokeDasharray={`${C * 0.9 * ring} ${C}`} transform="rotate(-118 150 150)" strokeLinecap="round" />
        <circle cx={150 + 118 * Math.cos((-128 * Math.PI) / 180)} cy={150 + 118 * Math.sin((-128 * Math.PI) / 180)} r={9} fill="url(#lg)" opacity={ring} />
        <g opacity={crown} transform={`translate(0 ${(1 - crown) * -30})`}>
          <path d="M112,92 L118,62 L133,80 L150,56 L167,80 L182,62 L188,92 Z" fill="url(#lg)" />
          {[118, 150, 182].map((x, i) => (
            <circle key={i} cx={x} cy={i === 1 ? 52 : 58} r={5.5} fill="url(#lg)" />
          ))}
        </g>
        <text x="150" y="214" textAnchor="middle" style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: 168, fontVariationSettings: opsz(96) }} fill="url(#lg)" opacity={letter}>
          B
        </text>
        <text x="150" y="330" textAnchor="middle" style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: 36, letterSpacing: 10, fontVariationSettings: opsz(24) }} fill="url(#lg)" opacity={name}>
          BALKANIK
        </text>
      </svg>
    </div>
  );
};

/** Logo: big with sparks on the first cut, then it parks in the top-left corner; big again at the end. */
const LogoTrack: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  if (t < 1.93) return null;
  const intro = ramp(t, 1.93, 2.75, Easing.linear);
  const park = ramp(t, 2.3, 2.75, easeInOut);
  const leave = ramp(t, 15.9, 16.15);
  const finale = ramp(t, 16.1, 16.9);
  if (finale > 0) {
    return (
      <AbsoluteFill style={{ alignItems: "center", top: 120 }}>
        <Logo k={finale} size={300} sparks={1 - ramp(t, 17.0, 18.0) * 0.6} f={f} />
      </AbsoluteFill>
    );
  }
  const aside = Math.max(life(t, 8.2, 11.5, 0.15, 0.2), life(t, 13.8, 16.1, 0.15, 0.2));
  const size = interpolate(park, [0, 1], [280, 120]);
  const x = interpolate(park, [0, 1], [540 - 140, 48]);
  const y = interpolate(park, [0, 1], [130, 120]);
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: (1 - leave) * (1 - aside * park) }}>
      <Logo k={intro * 1.4} size={size} sparks={1 - park} f={f} />
    </div>
  );
};

/** Gold ticket: flies in face-down on "prețul", flips on "499". */
const Ticket: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const a = 13.9;
  const flipT = 14.58;
  const b = 16.1;
  if (t < a || t > b) return null;
  const inK = ramp(t, a, a + 0.5, back);
  const flip = ramp(t, flipT, flipT + 0.42, easeInOut);
  const out = ramp(t, b - 0.25, b, Easing.in(Easing.quad));
  const rotY = 180 * (1 - flip);
  const showFront = rotY < 90;
  const floatY = Math.sin(f * 0.12) * 6;
  const shine = ramp(t, flipT + 0.4, flipT + 1.1);
  const W_ = 860;
  const H_ = 300;
  const shape = `M24,0 H${W_ - 24} Q${W_},0 ${W_},24 V${H_ / 2 - 28} A28,28 0 0 0 ${W_},${H_ / 2 + 28} V${H_ - 24} Q${W_},${H_} ${W_ - 24},${H_} H24 Q0,${H_} 0,${H_ - 24} V${H_ / 2 + 28} A28,28 0 0 0 0,${H_ / 2 - 28} V24 Q0,0 24,0 Z`;
  return (
    <AbsoluteFill style={{ top: 150 + floatY, alignItems: "center", opacity: 1 - out }}>
      <div
        style={{
          width: W_,
          height: H_,
          position: "relative",
          translate: `${(1 - inK) * 700}px ${(1 - inK) * -200 - out * 120}px`,
          rotate: `${(1 - inK) * 25 - 3}deg`,
          transform: `perspective(1400px) rotateY(${rotY}deg)`,
          scale: `${1 - out * 0.2}`,
          filter: "drop-shadow(0 18px 30px rgba(0,0,0,0.7)) drop-shadow(0 0 22px rgba(245,200,76,0.35))",
        }}
      >
        <svg width={W_} height={H_} style={{ position: "absolute", overflow: "visible" }}>
          <defs>
            <linearGradient id="tk" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#1d1408" />
              <stop offset="1" stopColor="#0b0804" />
            </linearGradient>
            <linearGradient id="tkb" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fff1c2" />
              <stop offset="0.5" stopColor="#d9a63c" />
              <stop offset="1" stopColor="#f7d888" />
            </linearGradient>
          </defs>
          <path d={shape} fill="url(#tk)" stroke="url(#tkb)" strokeWidth="5" />
          <path d={`M${W_ - 230},26 V${H_ - 26}`} stroke="#d9a63c" strokeWidth="3" strokeDasharray="10 10" opacity={showFront ? 1 : 0} />
        </svg>
        {showFront ? (
          <div style={{ position: "absolute", inset: 0, display: "flex" }}>
            <div style={{ width: W_ - 230, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
              <div style={{ fontFamily: LABEL, fontWeight: 600, fontSize: 22, letterSpacing: "0.42em", color: GOLD }}>REVELION 2027 · BALKANIK</div>
              <GoldText size={116} font={LABEL} weight={600} spacing="0.02em" style={{ marginTop: 6 }}>
                499 RON
              </GoldText>
              <div style={{ fontFamily: LABEL, fontWeight: 500, fontSize: 26, letterSpacing: "0.12em", color: "#fff", marginTop: 4 }}>/ PERSOANĂ · PÂNĂ PE 31.12.2026</div>
            </div>
            <div style={{ width: 230, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
              <div style={{ fontFamily: LABEL, fontWeight: 600, fontSize: 20, letterSpacing: "0.3em", color: "#fff" }}>LA INTRARE</div>
              <GoldText size={74} font={LABEL} weight={600} spacing="0">
                549
              </GoldText>
              <div style={{ fontFamily: LABEL, fontWeight: 600, fontSize: 22, letterSpacing: "0.34em", color: GOLD }}>RON</div>
            </div>
            <div style={{ position: "absolute", inset: 0, background: `linear-gradient(110deg, rgba(255,255,255,0) ${shine * 140 - 30}%, rgba(255,245,220,0.35) ${shine * 140 - 15}%, rgba(255,255,255,0) ${shine * 140}%)`, mixBlendMode: "screen" }} />
          </div>
        ) : (
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 30, transform: "scaleX(-1)" }}>
            <Emoji e="🎟️" size={110} />
            <GoldText size={180} weight={800}>
              ?
            </GoldText>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

/** Gold flash on every cut. */
const Flash: React.FC<{ f: number }> = ({ f }) => {
  let o = 0;
  CUTS.forEach((c, i) => {
    const d = f - c;
    const peak = i === 0 ? 0.9 : 0.5;
    if (d >= -2 && d < 0) o = Math.max(o, peak * (1 + d / 3) * 0.5);
    if (d >= 0 && d < 7) o = Math.max(o, peak * Math.exp(-d / 2.2));
  });
  if (o <= 0.01) return null;
  return <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 60% at 50% 38%, rgba(255,248,225,${o}), rgba(245,200,76,${o * 0.7}) 45%, rgba(120,70,10,${o * 0.25}) 100%)`, mixBlendMode: "screen" }} />;
};

/** Gold confetti burst on "Vă așteptăm cu drag pe toți!". */
const CONFETTI = (() => {
  const r = rng(2027);
  const cols = ["#f5c84c", "#fff1c2", "#d9a63c", "#ffffff", "#b8862b", "#f7d888"];
  return new Array(170).fill(0).map((_, i) => {
    const left = i % 2 === 0;
    return {
      x0: left ? 120 : 960,
      y0: 1480,
      vx: (left ? 1 : -1) * (120 + r() * 520),
      vy: -(1300 + r() * 900),
      w: 12 + r() * 10,
      h: 20 + r() * 14,
      spin: 4 + r() * 10,
      rot: r() * 360,
      c: cols[Math.floor(r() * cols.length)],
      sway: r() * 6.28,
      delay: r() * 0.12,
    };
  });
})();
const Confetti: React.FC<{ t: number }> = ({ t }) => {
  const t0 = 16.12;
  const u0 = t - t0;
  if (u0 < 0) return null;
  return (
    <AbsoluteFill>
      {CONFETTI.map((c, i) => {
        const u = u0 - c.delay;
        if (u < 0) return null;
        const k = 2.6;
        const e = (1 - Math.exp(-k * u)) / k;
        const x = c.x0 + c.vx * e + Math.sin(u * 3 + c.sway) * 30 * Math.min(1, u);
        const y = c.y0 + c.vy * e + 240 * u * u * 0.5 + 160 * Math.max(0, u - 0.6);
        if (y > 2000) return null;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: c.w,
              height: c.h,
              background: c.c,
              borderRadius: 2,
              rotate: `${c.rot + u * c.spin * 60}deg`,
              scale: `1 ${Math.cos(u * c.spin + c.sway)}`,
              boxShadow: "0 0 6px rgba(245,200,76,0.5)",
              opacity: 1 - ramp(u, 3.2, 4.2),
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** Word-by-word subtitles: 2–4 words, the spoken word in gold, a little under the middle. */
const Subtitles: React.FC<{ t: number }> = ({ t }) => {
  const i = CHUNKS.findIndex((c, k) => t >= c[0].s - 0.04 && t < CHUNK_END[k]);
  if (i < 0) return null;
  const c = CHUNKS[i];
  const k = ramp(t, c[0].s - 0.04, c[0].s + 0.1);
  return (
    <AbsoluteFill style={{ top: 1150, alignItems: "center" }}>
      <div style={{ display: "flex", columnGap: 26, rowGap: 4, scale: `${0.88 + 0.12 * k}`, opacity: Math.min(1, k * 1.5), maxWidth: 940, flexWrap: "wrap", justifyContent: "center" }}>
        {c.map((w, j) => {
          const next = c[j + 1]?.s ?? CHUNK_END[i];
          const on = t >= w.s - 0.03 && t < next;
          const said = t >= w.s - 0.03;
          return (
            <span
              key={j}
              style={{
                fontFamily: LABEL,
                fontWeight: 700,
                fontSize: 60,
                letterSpacing: "0.04em",
                textTransform: "uppercase",
                color: on ? GOLD : "#ffffff",
                opacity: said ? 1 : 0.55,
                WebkitTextStroke: "7px rgba(0,0,0,0.85)",
                paintOrder: "stroke fill",
                textShadow: on ? `0 0 24px ${GOLD}99, 0 6px 0 #000` : "0 6px 0 #000",
                scale: on ? "1.06" : "1",
                transformOrigin: "50% 60%",
                display: "inline-block",
              }}
            >
              {w.w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const EndCard: React.FC<{ t: number }> = ({ t }) => {
  const a = 17.38;
  if (t < a) return null;
  const k = (i: number) => ramp(t, a + i * 0.16, a + 0.5 + i * 0.16, back);
  const row = (i: number, el: React.ReactNode) => (
    <div style={{ opacity: Math.min(1, k(i) * 1.4), scale: `${0.7 + 0.3 * k(i)}`, translate: `0 ${(1 - k(i)) * 30}px` }}>{el}</div>
  );
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 46%, rgba(8,5,2,0.72) 56%, rgba(8,5,2,0.72) 74%, rgba(0,0,0,0) 80%)", opacity: ramp(t, a, a + 0.4) }} />
      <AbsoluteFill style={{ top: 990, alignItems: "center", gap: 14 }}>
        {row(
          0,
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <span style={{ fontFamily: DISPLAY, fontStyle: "italic", fontWeight: 500, fontVariationSettings: opsz(40), fontSize: 68, color: GOLD_HI, textShadow: "0 4px 18px rgba(0,0,0,0.8)" }}>Ne vedem la miezul nopții</span>
            <Emoji e="🥂" size={60} />
          </div>,
        )}
        {row(1, <div style={{ fontFamily: LABEL, fontWeight: 600, fontSize: 28, letterSpacing: "0.5em", color: "#fff", marginTop: 18 }}>REZERVĂRI</div>)}
        {row(
          2,
          <GoldText size={88} font={LABEL} weight={600} spacing="0.04em">
            0745 755 454
          </GoldText>,
        )}
        {row(3, <div style={{ fontFamily: LABEL, fontWeight: 500, fontSize: 28, letterSpacing: "0.24em", color: "#fff", textTransform: "uppercase", textShadow: "0 3px 12px rgba(0,0,0,0.9)" }}>Aleea Ciuleandra 17 · Constanța</div>)}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ composition */

export const Revelion27: React.FC<{ debugNoPlate?: boolean }> = ({ debugNoPlate = false }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const z = zoomAt(Math.min(f, FRAMES));
  const yearOn = t < 17.38;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      <AbsoluteFill style={{ scale: z, transformOrigin: "50% 32%" }}>
        {!debugNoPlate && <Plate f={f} />}
        {/* warm-black wash so gold reads as the light source */}
        <AbsoluteFill style={{ background: "radial-gradient(ellipse 90% 70% at 50% 40%, rgba(30,18,4,0.0), rgba(10,6,2,0.55) 100%)" }} />
        {/* behind her */}
        <Fireworks t={t} />
        {t >= 2.2 && <Backdrop t={t} />}
        {yearOn && <Year t={t} f={f} />}
        <Glitter t={t} />
        <Cutout f={f} />
        {/* in front of her, beside her hands */}
        <MysteryArtist t={t} f={f} />
        <HandLabel t={t} a={3.7} b={4.6} x={52} y={600} align="left" icon="🍽️" big="Bufet" small="suedez" />
        <Champagne t={t} f={f} />
        <HandLabel t={t} a={5.5} b={7.45} x={1010} y={600} align="right" icon="🥂" big="Open bar" small="toată noaptea" />
      </AbsoluteFill>

      <Flash f={f} />
      <Confetti t={t} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 75% at 50% 42%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.5) 100%)" }} />

      {/* top texts */}
      <TopText t={t} a={0.2} b={1.9} y={150}>
        <GoldText size={74}>Unde ești la 00:00?</GoldText>
      </TopText>
      <TopText t={t} a={8.3} b={9.5} y={160}>
        <Emoji e="✨" size={76} />
        <GoldText size={88}>Momente unice</GoldText>
      </TopText>
      <TopText t={t} a={9.55} b={11.4} y={160}>
        <Emoji e="🎉" size={76} />
        <GoldText size={88}>Atmosferă</GoldText>
      </TopText>
      <LogoTrack t={t} f={f} />
      <Ticket t={t} f={f} />
      <Subtitles t={t} />
      <EndCard t={t} />
      <Audio src={staticFile("footage/rev27/sfx.wav")} volume={0.22} /> {/* preview level; final mix: scripts/edit/revelion27-mix.sh */}
    </AbsoluteFill>
  );
};
