/** Join between the singer clip and the poster (clap at 23.3 s).  node scripts/edit/revelion-ad-sfx.ts <out.wav> */
import { Mix } from "../film/synth.ts";

const CLAP = 23.3;
const mix = new Mix(36.4);
mix.whoosh(CLAP, 1.1, 0.5, { reverse: true, up: true });
mix.impact(CLAP, 0.7);
mix.crackle(CLAP + 0.05, 0.8, 0.25);
mix.bells(CLAP + 0.05, [1046.5, 1318.5, 1568.0, 2093.0], 0.05, 0.05);
for (const t of [5.0, 9.6, 12.4, 18.6]) mix.pop(t, 0.2);
mix.master(process.argv[2]);
