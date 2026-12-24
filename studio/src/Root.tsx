import React from "react";
import { Composition, Folder } from "remotion";
import { Brief, briefSchema, defaultBrief, FPS, PALETTES } from "./brief";
import { calculateDailyMetadata, DailyShort } from "./DailyShort";
import { HowItsMade } from "./films/HowItsMade";
import { InThisWorldEp1 } from "./films/inThisWorld/Episode";
import { NumbersFilm } from "./films/numbers/Film";
import { BalcanicPromo, FRAMES as BALCANIC_FRAMES } from "./edits/balcanic/Promo";
import { BalkanikPromo2, FRAMES as BALKANIK2_FRAMES } from "./edits/balkanik2/Promo2";
import { FRAMES as REVELION_FRAMES, RevelionPromo } from "./edits/revelion/Revelion";
import { FRAMES as REV27_FRAMES, Revelion27 } from "./edits/revelion27/Revelion27";
import { FRAMES as SARB_FRAMES, SarbatoriProgram } from "./edits/sarbatori/Program";
import { FRAMES as NUMBERS_FRAMES } from "./films/numbers/timeline";
import { FRAMES as EP1_FRAMES } from "./films/inThisWorld/spec";
import { FPS as FILM_FPS, FRAMES as FILM_FRAMES } from "./films/howItsMade";

const vertical = { fps: FPS, width: 1080, height: 1920 } as const;

const preset = (over: Partial<Brief>): Brief => ({ ...defaultBrief, ...over });

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* The pipeline renders this one with --props=content/posts/<date>.json */}
      <Composition
        id="DailyShort"
        component={DailyShort}
        schema={briefSchema}
        defaultProps={defaultBrief}
        calculateMetadata={calculateDailyMetadata}
        durationInFrames={300}
        {...vertical}
      />
      {/* 60 s+ film: one shape through 5 build steps, music-grid montage */}
      <Folder name="Films">
        <Composition
          id="HowItsMade"
          component={HowItsMade}
          durationInFrames={FILM_FRAMES}
          fps={FILM_FPS}
          width={1080}
          height={1920}
        />
        {/* Series "În lumea asta…" – original voxel cast */}
        <Composition
          id="InThisWorldEp1"
          component={InThisWorldEp1}
          durationInFrames={EP1_FRAMES}
          fps={FILM_FPS}
          width={1080}
          height={1920}
        />
        {/* "In this world, everyone has a number above their head" – EN, narrated */}
        <Composition
          id="Numbers"
          component={NumbersFilm}
          durationInFrames={NUMBERS_FRAMES}
          fps={FILM_FPS}
          width={1080}
          height={1920}
        />
      </Folder>
      <Folder name="Edits">
        <Composition id="RevelionPromo" component={RevelionPromo} durationInFrames={REVELION_FRAMES} fps={30} width={1080} height={1920} />
        <Composition id="Revelion27" component={Revelion27} durationInFrames={REV27_FRAMES} fps={30} width={1080} height={1920} />
        <Composition id="SarbatoriProgram" component={SarbatoriProgram} durationInFrames={SARB_FRAMES} fps={30} width={1080} height={1920} />
        <Composition id="BalkanikPromo2" component={BalkanikPromo2} durationInFrames={BALKANIK2_FRAMES} fps={30} width={1080} height={1920} />
        <Composition id="BalcanicPromo" component={BalcanicPromo} durationInFrames={BALCANIC_FRAMES} fps={30} width={1080} height={1920} />
      </Folder>
      <Folder name="Styles">
        <Composition
          id="Glass"
          component={DailyShort}
          schema={briefSchema}
          defaultProps={preset({ style: "glass", palette: PALETTES[0] })}
          calculateMetadata={calculateDailyMetadata}
          durationInFrames={300}
          {...vertical}
        />
        <Composition
          id="Clay"
          component={DailyShort}
          schema={briefSchema}
          defaultProps={preset({
            style: "clay",
            palette: PALETTES[1],
            hook: "*Spider-Verse* look, din cod",
            beats: ["Toon shading + halftone", "Contur de cerneală", "Buclă *perfectă*"],
          })}
          calculateMetadata={calculateDailyMetadata}
          durationInFrames={300}
          {...vertical}
        />
        <Composition
          id="Grid"
          component={DailyShort}
          schema={briefSchema}
          defaultProps={preset({
            style: "grid",
            palette: PALETTES[3],
            hook: "Cel mai *satisfying* loop",
            beats: ["121 de piloni", "2 valuri care se ciocnesc", "0 tăieturi"],
          })}
          calculateMetadata={calculateDailyMetadata}
          durationInFrames={300}
          {...vertical}
        />
      </Folder>
    </>
  );
};
