import { Audio, Video } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { rng } from "../../lib/loop";
import { SANS, SERIF } from "../../overlay/KineticText";
import edl from "./edl.json";

/**
 * Revelion 2027 promo (client footage, Romanian selfie video). Pauses are cut
 * as jump cuts (edl.json), alternate cuts punch in so they read as intentional,
 * "2027" gets a 2026→2027 flip with a gold burst, captions are word-level.
 */
export const FPS = 30;
const SEGMENTS = edl.segments as [number, number][];
const CLIP = edl.duration;
const END = 4.6; // long enough to read the offer (≈13 words)
export const FRAMES = Math.round((CLIP + END) * FPS);

type W = { w: string; start: number; end: number };
const WORDS = edl.words as W[];
const GOLD = "#f7c948";
const KEY = /^(revelion|rezervați|balkanik|constanța|2027|împreună|live|orchestra)/i;
const at = (m: string) => WORDS.find((w) => w.w.toLowerCase().startsWith(m))!.start;
const Y2027 = at("2027");
const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// cut timeline: where each segment starts in output time
const SEG_START: number[] = [];
SEGMENTS.forEach((_, i) => SEG_START.push(i === 0 ? 0 : SEG_START[i - 1] + (SEGMENTS[i - 1][1] - SEGMENTS[i - 1][0])));

const zoomAt = (t: number) => {
  const seg = Math.max(0, SEG_START.filter((s) => s <= t + 1e-6).length - 1);
  const jump = seg % 2 === 1 ? 0.07 : 0; // alternate framing on every jump cut
  const drift = interpolate(t, [0, CLIP], [1.02, 1.1], clamp);
  let punch = 0;
  for (const p of [at("revelion"), at("balkanik"), Y2027, at("orchestra")]) {
    const k = interpolate(t, [p - 0.05, p + 0.18], [0, 1], { ...clamp, easing: easeOut });
    const o = interpolate(t, [p + 1.0, p + 1.4], [0, 1], { ...clamp, easing: Easing.bezier(0.65, 0, 0.35, 1) });
    punch = Math.max(punch, 0.12 * k * (1 - o));
  }
  return drift + jump + punch;
};

const Footage: React.FC = () => {
  const t = Math.min(useCurrentFrame() / FPS, CLIP);
  const z = zoomAt(t);

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ scale: z, transformOrigin: "50% 33%" }}>
        {SEGMENTS.map(([a, b], i) => (
          <Sequence key={i} from={Math.round(SEG_START[i] * FPS)} durationInFrames={Math.round((b - a) * FPS)} layout="none">
            <Video src={staticFile("footage/revelion.mp4")} trimBefore={Math.round(a * FPS)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </Sequence>
        ))}
        {/* behind the end card: a muted, moving stretch of the clip (blurred by the card) */}
        <Sequence from={Math.round(CLIP * FPS)} layout="none">
          <Video src={staticFile("footage/revelion.mp4")} trimBefore={Math.round(8 * FPS)} volume={0} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </Sequence>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 70% at 50% 40%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)" }} />
    </AbsoluteFill>
  );
};

/** 2026 flips to 2027 with a gold burst, on the word. */
const BURST = (() => {
  const r = rng(2027);
  return new Array(46).fill(0).map(() => ({ a: r() * Math.PI * 2, v: 300 + r() * 650, s: 8 + r() * 16, spin: r() * 720 - 360, c: r() > 0.3 ? GOLD : "#ffffff" }));
})();
const YearFlip: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const flip = interpolate(t, [0.15, 0.45], [0, 1], { ...clamp, easing: Easing.bezier(0.65, 0, 0.35, 1) });
  const inK = interpolate(t, [0, 0.12], [0, 1], { ...clamp, easing: easeOut });
  const out = interpolate(t, [1.6, 1.9], [0, 1], clamp);
  const year = flip < 0.5 ? "2026" : "2027";
  const rot = flip < 0.5 ? flip * 180 : (flip - 1) * 180;
  return (
    <AbsoluteFill style={{ alignItems: "center", top: 1020, opacity: inK * (1 - out) }}>
      <div style={{ position: "relative" }}>
        <div
          style={{
            fontFamily: SANS,
            fontWeight: 800,
            fontSize: 230,
            letterSpacing: "-0.03em",
            color: flip < 0.5 ? "#ffffff" : GOLD,
            textShadow: flip < 0.5 ? "0 8px 40px rgba(0,0,0,0.6)" : `0 0 40px ${GOLD}, 0 0 90px ${GOLD}88`,
            transform: `perspective(900px) rotateX(${rot}deg)`,
          }}
        >
          {year}
        </div>
        {flip >= 0.5 &&
          BURST.map((p, i) => {
            const d = t - 0.3;
            const x = Math.cos(p.a) * p.v * d;
            const y = Math.sin(p.a) * p.v * d + 600 * d * d;
            return (
              <div
                key={i}
                style={{ position: "absolute", left: "50%", top: "50%", width: p.s, height: p.s * 0.5, background: p.c, translate: `${x}px ${y}px`, rotate: `${p.spin * d}deg`, opacity: Math.max(0, 1 - d / 1.4), borderRadius: 2 }}
              />
            );
          })}
      </div>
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
  if (w.w === "2027" && t < w.start + 1.6) return null; // the flip carries this word
  const next = WORDS[i + 1];
  const until = next && next.start - w.end < 0.4 ? next.start - 0.03 : w.end + 0.25;
  if (t >= until) return null;
  const text = w.w.replace(/[.,!?;:]+$/g, "");
  const key = KEY.test(text);
  const k = interpolate(t - w.start, [0, 0.09], [1.2, 1], clamp);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", top: 560 }}>
      <div
        style={{
          fontFamily: SANS,
          fontWeight: 800,
          fontSize: text.length > 10 ? 96 : 120,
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
  const out = interpolate(f, [2.4 * FPS, 2.7 * FPS], [0, 1], clamp);
  return (
    <>
      <AbsoluteFill style={{ opacity: 1 - out, background: "linear-gradient(180deg, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.3) 20%, rgba(0,0,0,0) 32%)" }} />
      <AbsoluteFill style={{ alignItems: "center", top: 210, opacity: 1 - out }}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 104, color: "#fff", textShadow: "0 6px 30px rgba(0,0,0,0.7)", translate: `0px ${(1 - inK) * -30}px` }}>
          REVELION <span style={{ color: GOLD }}>2027</span>
        </div>
        <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 72, color: GOLD, textShadow: "0 4px 20px rgba(0,0,0,0.7)", opacity: inK }}>
          Club Balkanik · Constanța
        </div>
      </AbsoluteFill>
    </>
  );
};

const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const k = interpolate(f, [0, 12], [0, 1], { extrapolateRight: "clamp", easing: easeOut });
  // offer lines land one after another
  const line = (i: number) => interpolate(f, [8 + i * 6, 20 + i * 6], [0, 1], { ...clamp, easing: easeOut });
  const row = (i: number, label: string, price: string) => (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 40, fontFamily: SANS, fontWeight: 700, fontSize: 48, color: "#fff", opacity: line(i), translate: `0px ${(1 - line(i)) * 20}px` }}>
      <span>{label}</span>
      <span style={{ color: GOLD }}>{price}</span>
    </div>
  );
  return (
    <AbsoluteFill style={{ background: `rgba(10,4,8,${0.78 * k})`, backdropFilter: `blur(${16 * k}px)`, alignItems: "center", justifyContent: "center" }}>
      <div style={{ textAlign: "center", opacity: k, translate: `0px ${(1 - k) * 30}px` }}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 56, letterSpacing: "0.3em", color: GOLD }}>REVELION</div>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 180, color: "#fff", lineHeight: 1, textShadow: `0 0 50px ${GOLD}66` }}>2027</div>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 52, color: GOLD, marginTop: 30, letterSpacing: "0.06em", opacity: line(0) }}>
          BUFET · OPEN BAR · MANELE LIVE
        </div>
        <div style={{ width: 760, margin: "34px auto 0", display: "flex", flexDirection: "column", gap: 14 }}>
          {row(1, "Până pe 6 decembrie", "450 RON")}
          {row(2, "După 6 decembrie", "499 RON")}
        </div>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 50, color: "#fff", marginTop: 44, letterSpacing: "0.06em", opacity: line(3) }}>CLUB BALKANIK · CONSTANȚA</div>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 44, color: GOLD, marginTop: 22, letterSpacing: "0.1em", opacity: line(4) }}>REZERVĂ-ȚI LOCUL!</div>
      </div>
    </AbsoluteFill>
  );
};

const bedVolume = (f: number) => {
  const t = f / FPS;
  if (t >= CLIP) return interpolate(t, [CLIP, CLIP + 0.4, CLIP + END - 0.4, CLIP + END], [0.22, 0.7, 0.7, 0], { extrapolateRight: "clamp" });
  if (t >= Y2027 - 0.05 && t < Y2027 + 0.8) return 0.45; // let the impact through
  const speaking = WORDS.some((w) => t >= w.start - 0.15 && t <= w.end + 0.25);
  return speaking ? 0.15 : 0.3;
};

export const RevelionPromo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#000" }}>
    <Footage />
    <Hook />
    <Sequence from={Math.round(Y2027 * FPS)} durationInFrames={Math.round(2 * FPS)}>
      <YearFlip />
    </Sequence>
    <Sequence durationInFrames={Math.round(CLIP * FPS)}>
      <Captions />
    </Sequence>
    <Sequence from={Math.round(CLIP * FPS)}>
      <EndCard />
    </Sequence>
    <Audio src={staticFile("footage/revelion-beat.wav")} volume={bedVolume} />
  </AbsoluteFill>
);
