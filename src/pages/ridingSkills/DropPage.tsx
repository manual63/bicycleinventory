import { TechniqueDiagram } from "../../components/ridingSkills/TechniqueDiagram";
import { createDropScene } from "../../libs/ridingSkills/scenes/drop";
import { GEOMETRY } from "./geometryNote";

export const DropPage = () => (
  <TechniqueDiagram
    title="Off a drop to a downside landing"
    lede="Scrub the slider to ride off a wooden deck, over a gap and onto a downside landing. Roll up tall, sink low before the end of the deck, stand up a little and pull so the bike leaves level, then push the bars forward and angle the bike to land front wheel first."
    note={`${GEOMETRY} The deck ends with a gap about 3 feet wide; the landing starts about 2 feet below the deck and runs down at about 30°. The air path follows real projectile physics; the bike’s rotation in the air is choreographed to match the technique.`}
    ariaLabel="Side view of a mountain biker riding off a wooden drop deck onto a downside landing"
    createScene={createDropScene}
  />
);
