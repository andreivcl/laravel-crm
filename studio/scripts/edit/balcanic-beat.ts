/** Royalty-free club groove (124 BPM, A minor) for the Balcanic promo:  node scripts/edit/balcanic-beat.ts */
import path from "node:path";
import { ROOT } from "../lib.ts";
import { Mix } from "../film/synth.ts";

const DUR = 13.4;
const BPM = 124;
const B = 60 / BPM;
const mix = new Mix(DUR);
const CH = [
  [220.0, 261.63, 329.63],
  [174.61, 220.0, 261.63],
  [196.0, 246.94, 293.66],
  [164.81, 196.0, 246.94],
];
mix.pad(CH, B * 8, () => 0.35, () => 1400);
const ROOTS = [110, 87.31, 98, 82.41];
for (let i = 0; i * B < DUR; i++) {
  const t = i * B;
  mix.kick(t, 0.5);
  mix.hat(t + B / 2, 0.08, i % 2 ? 0.3 : -0.3);
  if (i % 2 === 1) mix.thud(t, 0.12); // clap body
  if (i % 2 === 1) mix.hat(t, 0.11);
  mix.bass(t + B / 2, ROOTS[Math.floor(i / 8) % 4], 0.12, 0.25);
}
const out = path.join(ROOT, "public/footage/balcanic-beat.wav");
const m = mix.master(out);
console.log(`✓ ${out} ${m.lufs} LUFS`);
