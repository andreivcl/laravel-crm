/** Festive club groove for the 2nd Balkanik promo (124 BPM, sleigh-bell hats):  node scripts/edit/balkanik2-beat.ts */
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "../lib.ts";
import { Mix } from "../film/synth.ts";

const words = JSON.parse(fs.readFileSync(path.join(ROOT, "src/edits/balkanik2/words.json"), "utf8")) as { w: string; start: number }[];
const TURN = words.find((w) => w.w === "Dar")!.start - 0.25;
const DUR = 16.2;
const BPM = 124;
const B = 60 / BPM;
const mix = new Mix(DUR);
mix.pad(
  [
    [261.63, 329.63, 392.0],
    [220.0, 261.63, 329.63],
    [174.61, 220.0, 261.63],
    [196.0, 246.94, 293.66],
  ],
  B * 8,
  (t) => (t < TURN ? 0.5 : 0.35),
  () => 1500,
);
// intro: just bells + pad while she admires the tree; groove drops on the turn
mix.bells(0.05, [1046.5, 1318.5, 1568.0, 2093.0], 0.06, 0.12);
mix.whoosh(TURN + 0.1, 0.6, 0.25, { pan: 0.5 });
mix.impact(TURN + 0.12, 0.35);
const ROOTS = [130.81, 110, 87.31, 98];
for (let i = 0; i * B < DUR; i++) {
  const t = i * B;
  if (t < TURN) {
    if (i % 2 === 0) mix.hat(t, 0.04); // sleigh bells only
    continue;
  }
  mix.kick(t, 0.5);
  mix.hat(t + B / 2, 0.08, i % 2 ? 0.3 : -0.3);
  mix.hat(t + B / 4, 0.03, 0.5);
  mix.hat(t + (3 * B) / 4, 0.03, -0.5);
  if (i % 2 === 1) mix.thud(t, 0.12);
  mix.bass(t + B / 2, ROOTS[Math.floor(i / 8) % 4], 0.12, 0.25);
  if (i % 8 === 0) mix.bells(t, [2093.0, 2637.0], 0.03, 0.06);
}
const out = path.join(ROOT, "public/footage/balkanik2-beat.wav");
console.log(`✓ ${out} ${mix.master(out).lufs} LUFS`);
