import { TechniqueDiagram } from "../../components/ridingSkills/TechniqueDiagram";
import { createTerrainScene } from "../../libs/ridingSkills/scenes/terrain";
import { ARMS_NOTE, GEOMETRY } from "./geometryNote";

const createScene = () => createTerrainScene({ kind: "rock", H: 17, w: 48, x0: -150, x1: 110, speed: 110 });

export const RockPage = () => (
  <TechniqueDiagram
    title="Up and over a big rock"
    lede="Scrub the slider to ride over a big rock. You roll up standing tall and active, let the bike come up into you as the front climbs, stay low and centered over the top, then extend down the back side."
    note={`${GEOMETRY} The rock is about 17" tall and 8 feet long. ${ARMS_NOTE}`}
    ariaLabel="Side view of a mountain biker riding up and over a large rock, with the rider compressing and extending as the bike pitches"
    createScene={createScene}
  />
);
