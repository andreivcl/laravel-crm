/** Party groove for the Revelion promo: riser into "2027", impact on it.  node scripts/edit/revelion-beat.ts */
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "../lib.ts";
import { Mix } from "../film/synth.ts";

const edl = JSON.parse(fs.readFileSync(path.join(ROOT, "src/edits/revelion/edl.json"), "utf8")) as { duration: number; words: { w: string; start: number }[] };
const Y = edl.words.find((w) => w.w === "2027")!.start;
const DUR = edl.duration + 2.4;
const B = 60 / 126;
const mix = new Mix(DUR);
mix.pad(
  [
    [220.0, 277.18, 329.63],
    [185.0, 220.0, 277.18],
    [246.94, 293.66, 369.99],
    [164.81, 207.65, 246.94],
  ],
  B * 8,
  (t) => (t > Y - 2 && t < Y ? 0.6 : 0.35),
  (t) => (t < Y ? 1200 : 2600),
);
const ROOTS = [110, 92.5, 123.47, 82.41];
for (let i = 0; i * B < DUR; i++) {
  const t = i * B;
  const build = t > Y - 1.9 && t < Y; // drums drop out under the riser
  if (!build) {
    mix.kick(t, 0.5);
    if (i % 2 === 1) mix.thud(t, 0.12);
    mix.bass(t + B / 2, ROOTS[Math.floor(i / 8) % 4], 0.12, 0.25);
  }
  mix.hat(t + B / 2, build ? 0.04 : 0.08, i % 2 ? 0.3 : -0.3);
}
mix.riser(Y - 1.9, Y - 0.02, 0.3);
mix.impact(Y, 0.9);
mix.bells(Y + 0.05, [1046.5, 1318.5, 1568.0, 2093.0, 2637.0], 0.07, 0.05);
const out = path.join(ROOT, "public/footage/revelion-beat.wav");
console.log(`✓ ${out} ${mix.master(out).lufs} LUFS (2027 at ${Y.toFixed(2)} s)`);
