import { TechniqueDiagram } from "../../components/ridingSkills/TechniqueDiagram";
import { createWrongWayDropScene } from "../../libs/ridingSkills/scenes/wrongWayDrop";

export const WrongWayDropPage = () => (
  <TechniqueDiagram
    title="Wrong way: getting back too early off a drop"
    lede="The same drop, ridden the wrong way. The rider gets low and shoves their butt back before the end of the deck, skips the stand-up and pull, and the front wheel dives into the gap. With straight arms there is nothing left to give, so the bars yank them forward and over."
    note="Same deck, gap and landing as the drop done right, so you can compare the two side by side. The crash is a stylized cartoon, not a physics simulation."
    ariaLabel="Side view of a mountain biker who gets back too early on a drop, the front wheel dives and the rider goes over the bars"
    createScene={createWrongWayDropScene}
  />
);
