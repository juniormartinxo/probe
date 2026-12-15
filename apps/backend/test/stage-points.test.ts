import { describe, expect, it } from "vitest";
import { CURRENT_STAGE_POINTS_VERSION, stagePointsOf } from "../src/modules/process/stage-points.ts";
import { stages } from "../src/modules/process/stage.ts";

describe("Versions of the Stage Points list", () => {
  it("keep the same keys, in the same order, so that Questions and coverage still find their Point", () => {
    const keysOf = (version: number) => stages.map((stage) => stagePointsOf(version, stage).map((point) => point.key));

    for (let version = 2; version <= CURRENT_STAGE_POINTS_VERSION; version++) expect(keysOf(version)).toEqual(keysOf(1));
  });

  it("differ only in what each one meant to change", () => {
    const changed = stages.flatMap((stage) =>
      stagePointsOf(2, stage).filter((point, index) => JSON.stringify(point) !== JSON.stringify(stagePointsOf(1, stage)[index])),
    );

    expect(changed.map((point) => point.key)).toEqual(["systems_and_apis"]);
  });
});
