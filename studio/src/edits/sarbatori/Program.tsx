import { loadFont } from "@remotion/fonts";
import React from "react";
import { AbsoluteFill, Easing, Freeze, Img, interpolate, OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import { rng } from "../../lib/loop";

/**
 * Balkanik — holiday programme (25–27 Dec). Club footage as a dark, soft backdrop; the information leads.
 * Layout keeps clear of the bottom quarter (y > 1440) and the right edge (TikTok / Reels UI).
 */
export const FPS = 30;
const CLIP_FRAMES = 359;
export const FRAMES = 360;

const DISPLAY = "Bodoni Moda";
const LABEL = "Montserrat";
loadFont({ family: DISPLAY, url: staticFile("fonts/BodoniModa.ttf"), weight: "400 900" });
loadFont({ family: LABEL, url: staticFile("fonts/Montserrat.ttf"), weight: "100 900" });

const GOLD = "#f5c84c";
const GOLD_HI = "#fff1c2";
const GOLD_GRAD = "linear-gradient(180deg, #fff6d8 0%, #f9dc84 30%, #d9a63c 58%, #f7d888 78%, #a8741f 100%)";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
const ramp = (t: number, a: number, b: number, ease = easeOut) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: ease });

const PROGRAM = [
  { day: "25", wd: "Vineri", artist: "Denisa Răchită" },
  { day: "26", wd: "Sâmbătă", artist: "Ionuț de la Constanța" },
  { day: "27", wd: "Duminică", artist: "Demer" },
];

const Gold: React.FC<{ children: React.ReactNode; size: number; weight?: number; font?: string; spacing?: string; style?: React.CSSProperties }> = ({
  children,
  size,
  weight = 700,
  font = DISPLAY,
  spacing = "0.04em",
  style,
}) => (
  <div
    style={{
      fontFamily: font,
      fontWeight: weight,
      fontSize: size,
      fontVariationSettings: `"opsz" ${size >= 150 ? 72 : 11}`,
      letterSpacing: spacing,
      lineHeight: 1.04,
      textTransform: "uppercase",
      background: GOLD_GRAD,
      WebkitBackgroundClip: "text",
      backgroundClip: "text",
      color: "transparent",
      filter: "drop-shadow(0 3px 0 rgba(40,20,0,0.85)) drop-shadow(0 10px 24px rgba(0,0,0,0.8))",
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {children}
  </div>
);

const Backdrop: React.FC<{ f: number }> = ({ f }) => {
  const z = interpolate(f, [0, FRAMES], [1.08, 1.16]);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ scale: z }}>
        <Freeze frame={CLIP_FRAMES - 1} active={f >= CLIP_FRAMES}>
          <OffthreadVideo
            src={staticFile("footage/sarbatori/club.mp4")}
            volume={(fr) => interpolate(fr, [0, 12, FRAMES - 30, FRAMES - 1], [0, 0.55, 0.55, 0], clamp)}
            style={{ width: "100%", height: "100%", filter: "brightness(0.5) saturate(0.9) contrast(1.08) blur(2.5px)" }}
          />
        </Freeze>
      </AbsoluteFill>
      {/* warm-black wash: darker where the text sits, a little club light left at the edges */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(8,5,2,0.55) 0%, rgba(8,5,2,0.35) 25%, rgba(8,5,2,0.6) 45%, rgba(8,5,2,0.65) 72%, rgba(8,5,2,0.35) 100%)" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 90% 70% at 50% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.6) 100%)" }} />
    </AbsoluteFill>
  );
};

const GLITTER = (() => {
  const r = rng(1225);
  return new Array(55).fill(0).map(() => ({ x: 30 + r() * 1020, y: 80 + r() * 1400, s: 8 + r() * 18, ph: r() * 6.28, sp: 0.5 + r() * 1.2, drift: 8 + r() * 20 }));
})();
const Glitter: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    {GLITTER.map((g, i) => {
      const o = Math.max(0, Math.sin(t * g.sp * 2 + g.ph)) ** 3;
      return (
        <svg key={i} width={g.s} height={g.s} viewBox="-10 -10 20 20" style={{ position: "absolute", left: g.x, top: g.y - t * g.drift, opacity: o * 0.75, overflow: "visible" }}>
          <path d="M0,-10 C1,-2 2,-1 10,0 C2,1 1,2 0,10 C-1,2 -2,1 -10,0 C-2,-1 -1,-2 0,-10Z" fill="#fff6dc" />
          <circle r={6} fill={GOLD} opacity={0.25} />
        </svg>
      );
    })}
  </AbsoluteFill>
);

const Logo: React.FC<{ t: number }> = ({ t }) => {
  const k = ramp(t, 0.1, 0.9);
  const w = 300;
  const h = w * (925 / 845);
  const shine = interpolate(t % 4, [0.6, 2.0], [-0.3, 1.3], clamp);
  const url = `url(${staticFile("footage/rev27/logo_full.png")})`;
  return (
    <AbsoluteFill style={{ top: 120, alignItems: "center" }}>
      <div style={{ position: "relative", width: w, height: h, opacity: k, scale: `${0.85 + 0.15 * k}`, filter: `blur(${(1 - k) * 10}px)` }}>
        <Img src={staticFile("footage/rev27/logo_full.png")} style={{ position: "absolute", width: w, height: h, filter: "drop-shadow(0 0 18px rgba(245,200,76,0.45)) drop-shadow(0 6px 10px rgba(0,0,0,0.7))" }} />
        <div
          style={{
            position: "absolute",
            width: w,
            height: h,
            WebkitMaskImage: url,
            maskImage: url,
            WebkitMaskSize: "100% 100%",
            maskSize: "100% 100%",
            background: `linear-gradient(110deg, rgba(255,255,255,0) ${shine * 100 - 12}%, rgba(255,250,230,0.85) ${shine * 100}%, rgba(255,255,255,0) ${shine * 100 + 12}%)`,
            mixBlendMode: "screen",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

const Title: React.FC<{ t: number }> = ({ t }) => {
  const line = (i: number) => ramp(t, 0.55 + i * 0.18, 1.25 + i * 0.18);
  const rule = ramp(t, 1.0, 1.8);
  return (
    <AbsoluteFill style={{ top: 470, alignItems: "center" }}>
      <div style={{ opacity: line(0), translate: `0 ${(1 - line(0)) * 24}px`, fontFamily: LABEL, fontWeight: 600, fontSize: 30, letterSpacing: "0.5em", color: "#fff", marginLeft: "0.5em" }}>PROGRAM DE</div>
      <div style={{ opacity: line(1), translate: `0 ${(1 - line(1)) * 30}px`, filter: `blur(${(1 - line(1)) * 8}px)`, marginTop: 6 }}>
        <Gold size={112} weight={700} spacing="0.06em">
          Sărbători
        </Gold>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 14 }}>
        <div style={{ width: 150 * rule, height: 2, background: `linear-gradient(90deg, rgba(245,200,76,0), ${GOLD})` }} />
        <div style={{ fontFamily: LABEL, fontWeight: 500, fontSize: 24, letterSpacing: "0.4em", color: GOLD_HI, opacity: rule, marginLeft: "0.4em" }}>25 · 26 · 27 DECEMBRIE</div>
        <div style={{ width: 150 * rule, height: 2, background: `linear-gradient(90deg, ${GOLD}, rgba(245,200,76,0))` }} />
      </div>
    </AbsoluteFill>
  );
};

const Row: React.FC<{ t: number; i: number }> = ({ t, i }) => {
  const p = PROGRAM[i];
  const a = 1.7 + i * 0.45;
  const k = ramp(t, a, a + 0.7);
  const border = ramp(t, a + 0.1, a + 0.9, Easing.inOut(Easing.cubic));
  const shine = ramp(t, a + 0.5, a + 1.4, Easing.inOut(Easing.quad));
  const nameSize = Math.min(58, 640 / (p.artist.length * 0.68)); // fit the longest name on one line
  return (
    <div
      style={{
        position: "relative",
        width: 900,
        height: 168,
        display: "flex",
        alignItems: "center",
        opacity: k,
        translate: `${(1 - k) * -60}px 0`,
        background: "linear-gradient(90deg, rgba(20,12,4,0.78), rgba(20,12,4,0.55))",
        borderRadius: 14,
        boxShadow: "0 18px 40px rgba(0,0,0,0.55)",
        overflow: "hidden",
      }}
    >
      {/* gold hairline frame drawn in */}
      <div style={{ position: "absolute", inset: 0, borderRadius: 14, border: "2px solid rgba(245,200,76,0.75)", clipPath: `inset(0 ${100 - border * 100}% 0 0)` }} />
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(105deg, rgba(255,255,255,0) ${shine * 140 - 30}%, rgba(255,240,200,0.16) ${shine * 140 - 15}%, rgba(255,255,255,0) ${shine * 140}%)` }} />
      <div style={{ width: 190, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <Gold size={92} weight={700} spacing="0" style={{ lineHeight: 0.95 }}>
          {p.day}
        </Gold>
        <div style={{ fontFamily: LABEL, fontWeight: 600, fontSize: 20, letterSpacing: "0.34em", color: GOLD_HI, marginTop: 6, marginLeft: "0.34em" }}>DECEMBRIE</div>
      </div>
      <div style={{ width: 2, height: 110, background: "linear-gradient(180deg, rgba(245,200,76,0), rgba(245,200,76,0.9), rgba(245,200,76,0))" }} />
      <div style={{ flex: 1, paddingLeft: 32, paddingRight: 20, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div style={{ fontFamily: LABEL, fontWeight: 600, fontSize: 22, letterSpacing: "0.4em", color: GOLD, textTransform: "uppercase" }}>{p.wd}</div>
        <div
          style={{
            fontFamily: DISPLAY,
            fontWeight: 700,
            fontVariationSettings: '"opsz" 11',
            fontSize: nameSize,
            letterSpacing: "0.02em",
            color: "#fff",
            textTransform: "uppercase",
            textShadow: "0 3px 0 rgba(0,0,0,0.6), 0 8px 22px rgba(0,0,0,0.7)",
            marginTop: 6,
            whiteSpace: "nowrap",
          }}
        >
          {p.artist}
        </div>
      </div>
    </div>
  );
};

const Contact: React.FC<{ t: number }> = ({ t }) => {
  const k = ramp(t, 3.6, 4.3);
  return (
    <AbsoluteFill style={{ top: 1290, alignItems: "center", opacity: k, translate: `0 ${(1 - k) * 20}px` }}>
      <div style={{ fontFamily: LABEL, fontWeight: 600, fontSize: 24, letterSpacing: "0.5em", color: "#fff", marginLeft: "0.5em" }}>REZERVĂRI</div>
      <Gold size={70} font={LABEL} weight={600} spacing="0.05em" style={{ marginTop: 6 }}>
        0745 755 454
      </Gold>
      <div style={{ fontFamily: LABEL, fontWeight: 500, fontSize: 22, letterSpacing: "0.26em", color: "#fff", marginTop: 8, textShadow: "0 2px 8px rgba(0,0,0,0.9)" }}>ALEEA CIULEANDRA 17 · CONSTANȚA</div>
    </AbsoluteFill>
  );
};

export const SarbatoriProgram: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Backdrop f={f} />
      <Glitter t={t} />
      <Logo t={t} />
      <Title t={t} />
      <AbsoluteFill style={{ top: 690, alignItems: "center", gap: 22 }}>
        {PROGRAM.map((_, i) => (
          <Row key={i} t={t} i={i} />
        ))}
      </AbsoluteFill>
      <Contact t={t} />
    </AbsoluteFill>
  );
};
