/** Sound effects for the Revelion 2027 promo (no music: the client adds it in TikTok).  node scripts/edit/revelion27-sfx.ts */
import path from "node:path";
import { ROOT } from "../lib.ts";
import { Mix } from "../film/synth.ts";

const DUR = 618 / 30;
const CUTS = [58, 110, 137, 225, 342, 435, 482, 522].map((f) => f / 30);
const mix = new Mix(DUR);

// 2026 flies in, shimmers
mix.whoosh(0.42, 0.8, 0.35, { reverse: true });
mix.thud(0.5, 0.35);
mix.bells(0.55, [2093.0, 2637.0, 3136.0], 0.05, 0.06);
// the 6 shatters and re-forms as 7
mix.crackle(1.42, 0.45, 0.35);
mix.whoosh(1.98, 0.6, 0.3, { reverse: true, up: true });
mix.impact(1.93, 0.55);
mix.bells(2.0, [1046.5, 1318.5, 1568.0, 2093.0], 0.06, 0.05);
// fireworks
for (const [t, g, pan] of [
  [1.93, 0.5, 0], [2.1, 0.35, -0.5], [2.28, 0.35, 0.5], [2.55, 0.25, -0.3], [2.8, 0.25, 0.3],
  [9.72, 0.22, -0.5], [9.9, 0.22, 0.5], [16.12, 0.5, 0], [16.35, 0.32, -0.5], [16.55, 0.32, 0.5], [17.6, 0.2, -0.3], [17.95, 0.2, 0.3],
] as const) {
  mix.boom(t, g, pan);
  mix.crackle(t + 0.45, 0.9, g * 0.6);
}
// cuts
for (const c of CUTS) mix.whoosh(c, 0.35, 0.16);
// ARTIȘTI SURPRIZĂ: mysterious descending sparkle
mix.whoosh(2.5, 0.6, 0.2, { up: true });
mix.bells(2.5, [1568.0, 1318.5, 1046.5, 784.0], 0.05, 0.09);
mix.pop(2.55, 0.25, 0.4);
// BUFET
mix.pop(3.72, 0.35, -0.4);
mix.bells(3.76, [2093.0], 0.07);
// OPEN BAR: label, clink on "bar", fizz
mix.pop(5.52, 0.35, 0.4);
mix.clink(5.9, 0.55, -0.3);
mix.fizz(5.95, 1.5, 0.5);
// MOMENTE UNICE / ATMOSFERĂ
mix.bells(8.3, [1318.5, 1568.0, 2093.0, 2637.0], 0.05, 0.05);
mix.pop(8.32, 0.3);
mix.whoosh(9.6, 0.5, 0.25, { up: true });
mix.pop(9.58, 0.3);
// ticket: flies in, flips, ka-ching
mix.whoosh(14.15, 0.7, 0.35, { pan: 0.6 });
mix.whoosh(14.75, 0.4, 0.25);
mix.tick(14.8, 0.35, true);
mix.bells(14.85, [2637.0, 3136.0, 3951.1], 0.07, 0.04);
// finale: popper + confetti
mix.popper(16.12, 0.6, -0.4);
mix.popper(16.14, 0.6, 0.4);
mix.bells(16.2, [1046.5, 1318.5, 1568.0, 2093.0, 2637.0], 0.05, 0.06);
// end card rows
for (let i = 0; i < 4; i++) mix.tick(17.4 + i * 0.16, 0.12, i % 2 === 0);

const out = path.join(ROOT, "public/footage/rev27/sfx.wav");
console.log(`✓ ${out}`, mix.master(out));
