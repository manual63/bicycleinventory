import { TechniqueDiagram } from "../../components/ridingSkills/TechniqueDiagram";
import { createStayCenteredScene } from "../../libs/ridingSkills/scenes/stayCentered";
import { ARMS_NOTE, GEOMETRY } from "./geometryNote";

export const StayCenteredPage = () => (
  <TechniqueDiagram
    title="Stay centered on the bike"
    lede="Pitch the bike down a roll-in or up over a log pile. In the attack position your hips stay over the bottom bracket, and your arms and legs let the bike rotate underneath you."
    note={`${GEOMETRY} The bike pivots around the bottom bracket. ${ARMS_NOTE}`}
    ariaLabel="Side view of a mountain biker in the attack position on a bike that pitches forward and back"
    createScene={createStayCenteredScene}
  />
);
