import { TechniqueDiagram } from "../../components/ridingSkills/TechniqueDiagram";
import { createTerrainScene } from "../../libs/ridingSkills/scenes/terrain";
import { GEOMETRY } from "./geometryNote";

const createScene = () =>
  createTerrainScene({
    kind: "slope",
    m: 0.7,
    r: 6,
    b: 84,
    x0: -160,
    x1: 45,
    speed: 110,
    wrongWay: { backX: -18, backY: 21, backAng: 45 },
    yank: true,
    crash: true,
  });

export const WrongWayRollInPage = () => (
  <TechniqueDiagram
    title="Wrong way: getting back too early"
    lede="A common mistake on steep roll-ins: shoving your butt behind the seat and over the rear wheel before the bike tips over the edge. It feels safe, but your arms are already straight, so when the nose drops there is no room left and the bars yank you forward."
    note={`${GEOMETRY} The slope is about 35°, the same as the very steep roll-in, so you can compare the two side by side.`}
    ariaLabel="Side view of a mountain biker who shifts far back before a steep slope and gets pulled forward by the bars as the bike pitches down"
    createScene={createScene}
  />
);
