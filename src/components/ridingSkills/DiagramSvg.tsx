import type { Vec } from "../../libs/ridingSkills/math";
import type { Paint, Shape } from "../../libs/ridingSkills/shapes";

/** World space is y-up; SVG is y-down. */
const fy = (y: number) => -y;
const pts = (points: Vec[]) => points.map((p) => `${p.x.toFixed(2)},${fy(p.y).toFixed(2)}`).join(" ");
const paint = (p: Paint | "none") => (p === "none" ? "none" : `var(--rs-${p})`);

function renderShape(s: Shape, key: number) {
  switch (s.kind) {
    case "line":
      return (
        <line
          key={key}
          x1={s.a.x}
          y1={fy(s.a.y)}
          x2={s.b.x}
          y2={fy(s.b.y)}
          stroke={paint(s.color)}
          strokeWidth={s.width}
          strokeLinecap="round"
          strokeDasharray={s.dash}
          opacity={s.opacity}
        />
      );
    case "circle":
      return (
        <circle
          key={key}
          cx={s.c.x}
          cy={fy(s.c.y)}
          r={s.r}
          fill={paint(s.fill)}
          stroke={s.stroke && paint(s.stroke)}
          strokeWidth={s.strokeWidth}
        />
      );
    case "polygon":
      return <polygon key={key} points={pts(s.points)} fill={paint(s.fill)} />;
    case "polyline":
      return <polyline key={key} points={pts(s.points)} fill="none" stroke={paint(s.color)} strokeWidth={s.width} />;
    case "ellipse":
      return <ellipse key={key} cx={s.c.x} cy={fy(s.c.y)} rx={s.rx} ry={s.ry} fill={paint(s.fill)} opacity={s.opacity} />;
    case "dome": {
      const y = fy(s.c.y);
      return <path key={key} d={`M${s.c.x - s.r} ${y} A${s.r} ${s.r} 0 0 1 ${s.c.x + s.r} ${y} Z`} fill={paint(s.fill)} />;
    }
    case "text":
      return (
        <text key={key} x={s.at.x} y={fy(s.at.y)} fontSize={s.size} fill={paint(s.fill)} fontFamily="inherit">
          {s.text}
        </text>
      );
    default: {
      // Exhaustiveness check: adding a Shape kind without handling it here is a type error.
      const unhandled: never = s;
      return unhandled;
    }
  }
}

type DiagramSvgProps = { viewBox: string; shapes: Shape[]; label: string };

export const DiagramSvg = ({ viewBox, shapes, label }: DiagramSvgProps) => (
  <svg viewBox={viewBox} role="img" aria-label={label} style={{ display: "block", width: "100%", height: "auto" }}>
    {shapes.map(renderShape)}
  </svg>
);
