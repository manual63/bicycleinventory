import { TechniqueDiagram } from "../../components/ridingSkills/TechniqueDiagram";
import { createTabletopScene } from "../../libs/ridingSkills/scenes/tabletop";
import { GEOMETRY } from "./geometryNote";

export const TabletopPage = () => (
  <TechniqueDiagram
    title="Jumping a tabletop"
    lede="Scrub the slider to jump a dirt tabletop. Stand up to the jump on the face, pull back as the front leaves the lip, then push the bars forward and pull your knees up so the bike levels out. Let it keep rotating so it pitches forward and lands front wheel first on the downslope."
    note={`${GEOMETRY} The tabletop is about 26" tall with a 28° lip, an 8-foot deck and a 25° landing that runs out below the takeoff, like a jump on a hillside. Takeoff speed is about 8.5 mph. The air path follows real projectile physics; the bike’s rotation in the air is choreographed to match the technique.`}
    ariaLabel="Side view of a mountain biker jumping a tabletop, compressing and extending through takeoff, air and landing"
    createScene={createTabletopScene}
  />
);
