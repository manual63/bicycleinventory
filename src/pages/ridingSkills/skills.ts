import type { ComponentType } from "react";
import { DropPage } from "./DropPage";
import { RockPage } from "./RockPage";
import { StayCenteredPage } from "./StayCenteredPage";
import { SteepRollInPage } from "./SteepRollInPage";
import { TabletopPage } from "./TabletopPage";
import { VerySteepRollInPage } from "./VerySteepRollInPage";
import { WrongWayDropPage } from "./WrongWayDropPage";
import { WrongWayRollInPage } from "./WrongWayRollInPage";

export const SKILL_GROUPS = ["Fundamentals", "Features", "Common mistakes"] as const;
export type SkillGroup = (typeof SKILL_GROUPS)[number];

export type RidingSkill = {
  slug: string;
  label: string;
  group: SkillGroup;
  Page: ComponentType;
};

/** Single source of truth for the riding skills routes and menu. Order = menu order. */
export const RIDING_SKILLS: readonly RidingSkill[] = [
  { slug: "stay-centered", label: "Stay centered", group: "Fundamentals", Page: StayCenteredPage },
  { slug: "rock", label: "Up and over a rock", group: "Features", Page: RockPage },
  { slug: "steep-roll-in", label: "Steep roll-in", group: "Features", Page: SteepRollInPage },
  { slug: "very-steep-roll-in", label: "Very steep roll-in", group: "Features", Page: VerySteepRollInPage },
  { slug: "tabletop", label: "Tabletop jump", group: "Features", Page: TabletopPage },
  { slug: "drop", label: "Drop to a downside landing", group: "Features", Page: DropPage },
  { slug: "wrong-way-roll-in", label: "Getting back too early (roll-in)", group: "Common mistakes", Page: WrongWayRollInPage },
  { slug: "wrong-way-drop", label: "Getting back too early (drop)", group: "Common mistakes", Page: WrongWayDropPage },
];
