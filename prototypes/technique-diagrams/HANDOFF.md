# Riding technique diagrams: handoff notes

Eight working prototypes of interactive mountain bike technique diagrams for the ShadLife website. Each is a single self-contained HTML file (inline SVG + vanilla JS, no build step). Open any of them in a browser to see the intended behavior. **These prototypes are the spec: match them first, refactor second.**

The riding behavior was reviewed and corrected by Shad (45+ years riding, teaches technique) against his own video footage. Treat the rules below as requirements, not suggestions.

## The pages

| File | What it teaches | Control |
|---|---|---|
| `01-stay-centered-pitch.html` | Bike pivots around the BB; rider stays centered | Pitch slider ±25° |
| `02-up-and-over-rock.html` | Approach, climb, crest and descent over a ~17" rock | Ride-through slider |
| `03-steep-roll-in.html` | Flat approach into a ~25° slope and runout | Ride-through slider |
| `04-very-steep-roll-in.html` | ~35° slope: arms lock out, hips on top of the rear tire | Ride-through slider |
| `05-tabletop-jump.html` | Crouch, legs push / arms pull, level in the air, front-first landing | Ride-through slider |
| `06-drop-downside-landing.html` | Level deck, gap, 30° downside landing | Ride-through slider |
| `07-wrong-way-steep-roll-in.html` | Mistake: hips back too early, bars yank rider over, crash | Ride-through slider |
| `08-wrong-way-drop.html` | Mistake: hips back too early, front dives, bike flips, crash | Ride-through slider |

All pages have a Centered rider / Passenger toggle (passenger = rider rigidly locked to the bike), Play, live readouts (pitch, arm %, leg %, center of mass vs BB) and a coaching line that changes by phase.

## Non-negotiable rules (do not regress these)

1. **Cranks stay level with the ground.** Pedals and feet stay horizontal in world space while the frame pitches around the bottom bracket. The BB is the pivot between rider and bike. (Passenger mode is the exception: feet rotate with the bike.)
2. **Butt never goes past the rear tire.** Hips may get close to and sit on top of the rear tire, never overlap it. Enforced by a clamp: if the hip is closer than `R + 3.2"` to the rear axle, push hip and shoulder outward together.
3. **Arms are 3D, drawn in side view.** Hands are ~8" wider than shoulders (780mm bar) and elbows flare out ~60°, so the projected arm looks short and compact. Extension % uses the true 3D reach. See `ik3()`.
4. **Hands never leave the bars.** If the arms can't reach, the rider is pulled forward by rotating hips and shoulders around the BB until the hands reach (the "yank"). Mild on page 04 (a few inches), severe on the wrong-way pages.
5. **Hardtail.** No rear shock.
6. **Cap, not helmet.** A drawn helmet was tried and rejected; keep the simple cap until a better helmet is designed from a reference photo.
7. **Approach is upright and active**, not a deep crouch. The low attack position happens when committing to a feature (cresting, dropping in, before a lip or deck edge).

## Technique per page (validated)

- **Pitch (01):** nose-down = both knees bend (hips drop ~0.18"/°), torso flattens, arms extend; nose-up = legs straighten, arms bend. CoM stays over the BB.
- **Rock (02):** approach tall → front climbs, bars come up into the rider, arms bend first, then hips sink → low and centered at the crest → arms extend and rear knee bends down the back → stand up after.
- **Roll-ins (03, 04):** get low just before the edge → arms extend as the nose drops → stand up in the runout. On 04 arms lock red from ~22° and hips rest on top of the tire.
- **Tabletop (05):** crouch before the face → legs push up the face → "legs push, arms pull" off the lip → "allow the bike to come up": knees up, hips low, arms bent ~45–60% → "angle for the landing": nose rotates to ~29° (steeper than the 25° landing) → front wheel lands first, then rear.
- **Drop (06):** crouch before the deck edge → stand up a little and pull as the front leaves the deck; the front starts dropping before the rear leaves (≈5° nose-down at takeoff) → in the air the rider pushes the bars forward and lets the bike pitch, but stays fairly tall (legs ~85–90%) to save travel for the landing (no tuck) → compresses on impact → nose rotates to ~34° → front-first landing mid-slope.
- **Wrong ways (07, 08):** rider shifts hips behind the saddle over the rear wheel *before* the bike pitches (arms already ~94%) → as the nose drops there's no reach left → arms lock and the bars yank the rider forward → stylized cartoon crash (rider tumbles and ends lying face-down; bike endos or flips). Keep crashes cartoonish, not graphic.

## How the model works

- Units are inches. Bike coordinates: BB at origin, y up. 29er, 65° HTA, 470mm reach, 435mm chainstays, 170mm cranks, 44mm fork offset (drawn as ~19mm crown offset plus a small dropout jog so stanchions line up with the head tube).
- Rider segments: thigh 17, shin 16, upper arm 12.5, forearm 14, torso 22.
- Pose: `pose(pitch, crouch/moves)` gives hip and shoulder relative to the BB in world space. Key tuning values in `RD`: `dropDn`, `hipX`, `flatDn` (nose-down), `riseUp`, `rightUp` (nose-up), `upDx/upDy/upAng` (standing tall). Scene-specific overrides live in `SC.rd`.
- Knees: two-bone IK (`ik()`), knees bend forward. Elbows: `ik3()`.
- Limb colors: amber near the limit, red when locked out.
- Terrain pages (02–04, 07): wheel centers come from rolling a 14.6" radius circle over the terrain profile (precomputed lookup); front wheel placed at wheelbase distance. Pitch comes from the axle line. `crouchAt()` and `phaseAt()` set timing and coaching text. Pages 02–04 and 07 are built from one shared template; they differ only in the `SC` config object.
- Air pages (05, 06, 08): real projectile physics for the BB path; bike rotation in the air is keyframed (`airPitch()`). The rider choreography is in `moves()`, which returns crouch plus hip/torso offsets per phase. Takeoff uses a virtual surface so the bike leaves correctly (upward lip for the jump, gently dropping for the drop).
- Center of mass: weighted average of body segments.

## Suggested React port

- Put geometry, IK, pose, terrain and timeline math in pure TypeScript modules with no DOM, so they can be unit tested.
- One `<TechniqueDiagram>` component renders SVG from that math and takes a scene config. Each page becomes a config.
- Keep visuals and behavior identical to these prototypes first, then refactor.

## When making tweaks

- Describe changes in riding terms; most map to a few values in `RD`, `SC.rd` or `moves()`.
- After any change, render screenshots at several slider positions and check them before calling it done.
- Change one thing at a time, and commit before each tweak so it's easy to revert.
- Re-check the non-negotiable rules above after every change.
