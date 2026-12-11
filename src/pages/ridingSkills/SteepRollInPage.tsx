import { TechniqueDiagram } from "../../components/ridingSkills/TechniqueDiagram";
import { createTerrainScene } from "../../libs/ridingSkills/scenes/terrain";
import { ARMS_NOTE, GEOMETRY } from "./geometryNote";

const createScene = () =>
  createTerrainScene({ kind: "slope", m: 0.466, r: 5, b: 100, x0: -140, x1: 190, speed: 110, rd: { flatDn: 1.1 } });

export const SteepRollInPage = () => (
  <TechniqueDiagram
    title="Rolling into a steep slope"
    lede="Scrub the slider to ride from flat ground down a steep slope. You start standing tall and active, sink into the low attack position before the front wheel tips over the edge, stay centered down the slope, then stand back up in the runout."
    note={`${GEOMETRY} The slope is about 25° and drops roughly 4 feet. ${ARMS_NOTE}`}
    ariaLabel="Side view of a mountain biker rolling from flat ground down a steep slope, getting low before the edge and staying centered on the descent"
    createScene={createScene}
  />
);
