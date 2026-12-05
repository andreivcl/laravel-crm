import { Audio, Video } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { rng } from "../../lib/loop";
import { SANS, SERIF } from "../../overlay/KineticText";
import words from "./words.json";

/**
 * Second Balkanik promo (client footage, Romanian): she admires the Christmas
 * tree, turns to camera, announces Saturday night. Sparkles on the tree, a
 * zoom-whip on the turn, a beat that drops there. (Snow removed at the client's request;
 * the <Snow> component is kept for other edits.)
 */
export const FPS = 30;
const CLIP = 14.0;
const END = 2.2;
export const FRAMES = Math.round((CLIP + END) * FPS);

type W = { w: string; start: number; end: number };
const WORDS = words as W[];
const GOLD = "#f5c542";
const KEY = /^(frumos|petrecerea|sâmbătă|seară|balkanik|costin|bârjovanu|orchestră|drag)/i;
const at = (m: string) => WORDS.find((w) => w.w.toLowerCase().startsWith(m))!.start;
const TURN = at("dar") - 0.25; // she turns to camera here
const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
const clampOpts = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Framing: wide on her + the tree, whip-zoom on the turn, then a slow push with punch-ins. */
const framing = (t: number) => {
  if (t < TURN) {
    return { scale: interpolate(t, [0, TURN], [1.12, 1.2]), ox: 38, oy: 34, blur: 0 };
  }
  const d = t - TURN;
  const whip = interpolate(d, [0, 0.12, 0.45], [0.3, 0.12, 0], { ...clampOpts, easing: easeOut });
  const base = interpolate(t, [TURN, CLIP], [1.3, 1.42], clampOpts);
  let punch = 0;
  for (const p of [at("petrecerea"), at("balkanik"), at("costin"), at("vă")]) {
    const k = interpolate(t, [p - 0.05, p + 0.18], [0, 1], { ...clampOpts, easing: easeOut });
    const o = interpolate(t, [p + 1.0, p + 1.4], [0, 1], { ...clampOpts, easing: Easing.bezier(0.65, 0, 0.35, 1) });
    punch = Math.max(punch, 0.14 * k * (1 - o));
  }
  return { scale: base + whip + punch, ox: interpolate(d, [0, 0.4], [44, 50], clampOpts), oy: 28, blur: interpolate(d, [0, 0.15], [7, 0], clampOpts) };
};

const Footage: React.FC = () => {
  const t = Math.min(useCurrentFrame() / FPS, CLIP);
  const f = framing(t);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Video
        src={staticFile("footage/balkanik2.mp4")}
        style={{ width: "100%", height: "100%", objectFit: "cover", scale: f.scale, transformOrigin: `${f.ox}% ${f.oy}%`, filter: f.blur ? `blur(${f.blur}px)` : undefined }}
      />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 70% at 50% 40%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)" }} />
    </AbsoluteFill>
  );
};

/** Gentle snowfall: deterministic flakes on a loop, depth-sorted by size. */
const FLAKES = (() => {
  const r = rng(12);
  return new Array(90).fill(0).map(() => ({ x: r() * 1080, y: r() * 1920, v: 60 + r() * 120, s: 3 + r() * 9, sway: 10 + r() * 30, ph: r() * 6 }));
})();
export const Snow: React.FC<{ strength?: number }> = ({ strength = 1 }) => {
  const t = useCurrentFrame() / FPS;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: strength }}>
      {FLAKES.map((fl, i) => {
        const y = (fl.y + fl.v * t) % 1960 - 20;
        const x = fl.x + Math.sin(t * 0.9 + fl.ph) * fl.sway;
        return (
          <div
            key={i}
            style={{ position: "absolute", left: x, top: y, width: fl.s, height: fl.s, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0) 70%)", opacity: 0.35 + fl.s / 18 }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** Twinkles on the tree during the opening. */
const SPARKS = (() => {
  const r = rng(31);
  return new Array(14).fill(0).map(() => ({ x: 520 + r() * 460, y: 220 + r() * 900, ph: r() * 6, s: 30 + r() * 40 }));
})();
const Sparkles: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const fade = interpolate(t, [TURN - 0.2, TURN], [1, 0], clampOpts);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen", opacity: fade }}>
      {SPARKS.map((s, i) => {
        const k = Math.max(0, Math.sin(t * 3.2 + s.ph)) ** 6;
        return (
          <div key={i} style={{ position: "absolute", left: s.x - s.s / 2, top: s.y - s.s / 2, width: s.s, height: s.s, opacity: k, rotate: `${t * 40}deg` }}>
            <div style={{ position: "absolute", left: "48%", top: 0, width: "4%", height: "100%", background: "linear-gradient(transparent, #fff, transparent)" }} />
            <div style={{ position: "absolute", top: "48%", left: 0, height: "4%", width: "100%", background: "linear-gradient(90deg, transparent, #fff, transparent)" }} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

const Captions: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  let i = -1;
  WORDS.forEach((x, k) => {
    if (t >= x.start - 0.03) i = k;
  });
  if (i < 0) return null;
  const w = WORDS[i];
  const next = WORDS[i + 1];
  const until = next && next.start - w.end < 0.4 ? next.start - 0.03 : w.end + 0.25;
  if (t >= until) return null;
  const text = w.w.replace(/[.,!?;:]+$/g, "");
  const key = KEY.test(text);
  const k = interpolate(t - w.start, [0, 0.09], [1.2, 1], clampOpts);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", top: 520 }}>
      <div
        style={{
          fontFamily: SANS,
          fontWeight: 800,
          fontSize: text.length > 9 ? 104 : 124,
          color: key ? GOLD : "#ffffff",
          WebkitTextStroke: "12px #000",
          paintOrder: "stroke fill",
          textShadow: key ? `0 0 28px ${GOLD}88, 0 8px 0 #000` : "0 8px 0 #000",
          textTransform: "uppercase",
          scale: k,
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};

const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const inK = interpolate(f, [0, 8], [0, 1], { extrapolateRight: "clamp", easing: easeOut });
  const out = interpolate(f, [(TURN + 0.1) * FPS, (TURN + 0.4) * FPS], [0, 1], clampOpts);
  return (
    <>
      <AbsoluteFill style={{ opacity: 1 - out, background: "linear-gradient(180deg, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.3) 22%, rgba(0,0,0,0) 34%)" }} />
      <AbsoluteFill style={{ alignItems: "center", top: 220, opacity: 1 - out }}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 100, color: "#fff", textShadow: "0 6px 30px rgba(0,0,0,0.7)", translate: `0px ${(1 - inK) * -30}px` }}>
          SÂMBĂTĂ <span style={{ color: GOLD }}>SEARA</span>
        </div>
        <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 76, color: GOLD, textShadow: "0 4px 20px rgba(0,0,0,0.7)", opacity: inK }}>
          live la Balkanik
        </div>
      </AbsoluteFill>
    </>
  );
};

const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const k = interpolate(f, [0, 12], [0, 1], { extrapolateRight: "clamp", easing: easeOut });
  return (
    <AbsoluteFill style={{ background: `rgba(8,6,4,${0.72 * k})`, backdropFilter: `blur(${14 * k}px)`, alignItems: "center", justifyContent: "center" }}>
      <div style={{ textAlign: "center", opacity: k, translate: `0px ${(1 - k) * 30}px` }}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 64, letterSpacing: "0.3em", color: GOLD }}>BALKANIK</div>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 112, color: "#fff", lineHeight: 1.05, marginTop: 24 }}>
          SÂMBĂTĂ
          <br />
          SEARA
        </div>
        <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 68, color: GOLD, marginTop: 24 }}>Costin Bârjovanu &amp; orchestra</div>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 44, color: "#fff", marginTop: 40, letterSpacing: "0.1em" }}>VĂ AȘTEPTĂM CU DRAG!</div>
      </div>
    </AbsoluteFill>
  );
};

const bedVolume = (f: number) => {
  const t = f / FPS;
  if (t >= CLIP) return interpolate(t, [CLIP, CLIP + 0.4, CLIP + END - 0.4, CLIP + END], [0.22, 0.7, 0.7, 0], { extrapolateRight: "clamp" });
  const speaking = WORDS.some((w) => t >= w.start - 0.15 && t <= w.end + 0.25);
  return speaking ? 0.16 : 0.32;
};

export const BalkanikPromo2: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#000" }}>
    <Footage />
    <Sparkles />
    <Hook />
    <Sequence durationInFrames={Math.round(CLIP * FPS)}>
      <Captions />
    </Sequence>
    <Sequence from={Math.round(CLIP * FPS)}>
      <EndCard />
    </Sequence>
    <Audio src={staticFile("footage/balkanik2-beat.wav")} volume={bedVolume} />
  </AbsoluteFill>
);
