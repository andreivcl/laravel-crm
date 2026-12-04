import { Audio, Video } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { SANS, SERIF } from "../../overlay/KineticText";
import words from "./words.json";

/**
 * Social edit of a talking-head event promo (client footage, Romanian).
 * Footage is pre-graded/cleaned by ffmpeg into public/footage/balcanic.mp4;
 * this adds the punch-ins, word captions, hook title, end card and music bed.
 */
export const FPS = 30;
const CLIP = 11.33; // seconds of footage after trimming
const END = 2.0; // end card
export const FRAMES = Math.round((CLIP + END) * FPS);

type W = { w: string; start: number; end: number };
const WORDS = words as W[];
const GOLD = "#f5c542";
const KEY = /^(vineri|4|decembrie|iulian|pui|orchestră|balkanik|zori|incendiară|weekend)/i;
const at = (match: string) => WORDS.find((w) => w.w.toLowerCase().startsWith(match))!.start;

const easeOut = Easing.bezier(0.16, 1, 0.3, 1);

/** Zoom: slow push across the whole clip + quick punch-ins on the key beats. */
const zoomAt = (t: number) => {
  const base = interpolate(t, [0, CLIP], [1.2, 1.32]);
  const punches = [at("iulian"), at("balkanik"), at("zori"), at("incendiar")];
  let punch = 0;
  for (const p of punches) {
    const inK = interpolate(t, [p - 0.05, p + 0.18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeOut });
    const outK = interpolate(t, [p + 1.0, p + 1.4], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.65, 0, 0.35, 1) });
    punch = Math.max(punch, 0.16 * inK * (1 - outK));
  }
  return base + punch;
};

const Footage: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const z = zoomAt(Math.min(t, CLIP));
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Video
        src={staticFile("footage/balcanic.mp4")}
        style={{ width: "100%", height: "100%", objectFit: "cover", scale: z, transformOrigin: "50% 26%" }}
        volume={1}
      />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 70% at 50% 40%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)" }} />
    </AbsoluteFill>
  );
};

/** One word at a time; key words in the venue's gold. */
const Captions: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  // hold each word until the next one starts (no flicker in short gaps)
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
  const k = interpolate(t - w.start, [0, 0.09], [1.2, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", top: 520 }}>
      <div
        style={{
          fontFamily: SANS,
          fontWeight: 800,
          fontSize: text.length > 9 ? 108 : 126,
          color: key ? GOLD : "#ffffff",
          WebkitTextStroke: "12px #000",
          paintOrder: "stroke fill",
          textShadow: key ? `0 0 28px ${GOLD}88, 0 8px 0 #000` : "0 8px 0 #000",
          letterSpacing: "-0.01em",
          textTransform: "uppercase",
          scale: k,
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};

/** Hook: the date, readable before anyone hears it. */
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  // (wrapped in a fragment: scrim + title)
  const inK = interpolate(f, [0, 8], [0, 1], { extrapolateRight: "clamp", easing: easeOut });
  const outK = interpolate(f, [2.3 * FPS, 2.6 * FPS], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <>
    <AbsoluteFill style={{ opacity: 1 - outK }}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.35) 22%, rgba(0,0,0,0) 34%)" }} />
    </AbsoluteFill>
    <AbsoluteFill style={{ alignItems: "center", top: 230, opacity: 1 - outK }}>
      <div
        style={{
          fontFamily: SANS,
          fontWeight: 800,
          fontSize: 92,
          color: "#fff",
          letterSpacing: "0.02em",
          textShadow: "0 6px 30px rgba(0,0,0,0.7)",
          translate: `0px ${(1 - inK) * -30}px`,
          opacity: f === 0 ? 1 : inK,
        }}
      >
        VINERI · <span style={{ color: GOLD }}>4 DECEMBRIE</span>
      </div>
      <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 76, color: GOLD, marginTop: 6, textShadow: "0 4px 20px rgba(0,0,0,0.7)", opacity: inK }}>
        live până în zori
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
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 108, color: "#fff", lineHeight: 1.05, marginTop: 24 }}>
          VINERI
          <br />4 DECEMBRIE
        </div>
        <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 72, color: GOLD, marginTop: 24 }}>Iulian Puiu &amp; orchestra</div>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 44, color: "#fff", marginTop: 40, letterSpacing: "0.12em" }}>TE AȘTEPTĂM!</div>
      </div>
    </AbsoluteFill>
  );
};

/** Music bed ducks under the voice, opens up on the end card. */
const bedVolume = (f: number) => {
  const t = f / FPS;
  if (t >= CLIP) return interpolate(t, [CLIP, CLIP + 0.4, CLIP + END - 0.4, CLIP + END], [0.22, 0.7, 0.7, 0], { extrapolateRight: "clamp" });
  const speaking = WORDS.some((w) => t >= w.start - 0.15 && t <= w.end + 0.25);
  return speaking ? 0.16 : 0.3;
};

export const BalcanicPromo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#000" }}>
    <Footage />
    <Hook />
    <Sequence durationInFrames={Math.round(CLIP * FPS)}>
      <Captions />
    </Sequence>
    <Sequence from={Math.round(CLIP * FPS)}>
      <EndCard />
    </Sequence>
    <Audio src={staticFile("footage/balcanic-beat.wav")} volume={bedVolume} />
  </AbsoluteFill>
);
