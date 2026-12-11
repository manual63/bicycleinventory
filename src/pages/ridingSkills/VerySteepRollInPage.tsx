import { TechniqueDiagram } from "../../components/ridingSkills/TechniqueDiagram";
import { createTerrainScene } from "../../libs/ridingSkills/scenes/terrain";
import { ARMS_NOTE, GEOMETRY } from "./geometryNote";

const createScene = () =>
  createTerrainScene({
    kind: "slope",
    m: 0.7,
    r: 6,
    b: 84,
    x0: -140,
    x1: 180,
    speed: 110,
    rd: { hipX: 0.05, dropDn: 0.2, flatDn: 0.6 },
    yank: true,
    maxMsg:
      "Arms fully extended and hips right over the rear tire. This is the limit of the attack position: with no reach left, the bars start pulling you a few inches forward. Because you started centered, that small pull is survivable. Commit and let the bike run.",
  });

export const VerySteepRollInPage = () => (
  <TechniqueDiagram
    title="Rolling into a very steep slope"
    lede="The extreme version of the roll-in. On a slope this steep, staying centered takes everything you have: arms fully extended, hips low and back, right over the rear tire."
    note={`${GEOMETRY} The slope is about 35° and drops roughly 5 feet. ${ARMS_NOTE}`}
    ariaLabel="Side view of a mountain biker rolling into a very steep slope, arms fully extended and hips low over the rear tire"
    createScene={createScene}
  />
);
