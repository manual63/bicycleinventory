import PauseIcon from "@mui/icons-material/Pause";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import ReplayIcon from "@mui/icons-material/Replay";
import { Box, Button, Card, Slider, Stack, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { useState } from "react";
import { usePlayback } from "../../hooks/usePlayback";
import type { RiderMode } from "../../libs/ridingSkills/rider";
import type { Scene } from "../../libs/ridingSkills/scene";
import { DiagramSvg } from "./DiagramSvg";
import { diagramPaletteSx, toneColor } from "./diagramPalette";

type TechniqueDiagramProps = {
  title: string;
  lede: string;
  /** Small print under the diagram: geometry and feature dimensions. */
  note: string;
  /** Accessible description of the drawing. */
  ariaLabel: string;
  /** Called once on mount. Scenes precompute terrain lookups, so they are built lazily. */
  createScene: () => Scene;
};

export const TechniqueDiagram = ({ title, lede, note, ariaLabel, createScene }: TechniqueDiagramProps) => {
  // Lazy initial state: createScene runs once per mount, not on every render.
  const [scene] = useState(createScene);
  const [mode, setMode] = useState<RiderMode>("center");
  const { value, setValue, playing, toggle } = usePlayback({
    initial: scene.initial,
    step: scene.playStep,
    playFrom: scene.playFrom,
  });

  // Derived, not stored: the whole frame is a pure function of (value, mode).
  const frame = scene.frame(value, mode);

  // Keep the drawing short enough that the slider stays on screen with it. Height is capped via
  // width (width = height × aspect), so the whole card shrinks instead of letterboxing the SVG.
  const [, , vbWidth, vbHeight] = frame.viewBox.split(" ").map(Number);
  const maxDiagramWidth = `calc(max(280px, 100dvh - 300px) * ${vbWidth / vbHeight})`;

  return (
    <Box sx={diagramPaletteSx}>
      <Typography variant="h4" component="h2" gutterBottom>
        {title}
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 2, maxWidth: "62ch" }}>
        {lede}
      </Typography>

      <Card
        variant="outlined"
        sx={{
          bgcolor: "var(--rs-panel)",
          mx: "auto",
          // Half the column on desktop so the readouts below stay in view; full width on phones.
          maxWidth: { xs: maxDiagramWidth, md: `min(50%, ${maxDiagramWidth})` },
        }}
      >
        <DiagramSvg viewBox={frame.viewBox} shapes={frame.shapes} label={ariaLabel} />
      </Card>

      <Stack spacing={1.5} sx={{ mt: 2 }}>
        <Typography variant="h5" component="p" align="center" sx={{ fontWeight: 700 }}>
          {frame.heading}
        </Typography>
        <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
          <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
            {scene.slider.startLabel}
          </Typography>
          <Slider
            value={value}
            min={scene.slider.min}
            max={scene.slider.max}
            step={scene.slider.step}
            onChange={(_, v) => setValue(v as number)}
            aria-label={scene.slider.ariaLabel}
            sx={{ color: "var(--rs-frame)", "& .MuiSlider-thumb, & .MuiSlider-track": { transition: "none" } }}
          />
          <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
            {scene.slider.endLabel}
          </Typography>
        </Stack>
        <Stack direction="row" useFlexGap spacing={1.25} sx={{ flexWrap: "wrap", alignItems: "center" }}>
          <ToggleButtonGroup
            exclusive
            size="small"
            value={mode}
            onChange={(_, m: RiderMode | null) => m && setMode(m)}
            aria-label="Rider mode"
          >
            <ToggleButton value="center">Centered rider</ToggleButton>
            <ToggleButton value="passenger">Passenger</ToggleButton>
          </ToggleButtonGroup>
          <Button variant="outlined" onClick={toggle} startIcon={playing ? <PauseIcon /> : <PlayArrowIcon />}>
            {playing ? "Pause" : scene.labels.play}
          </Button>
          <Button variant="outlined" onClick={() => setValue(scene.initial)} startIcon={<ReplayIcon />}>
            {scene.labels.reset}
          </Button>
        </Stack>
      </Stack>

      <Card variant="outlined" sx={{ mt: 2, p: 2, display: "flex", gap: 1.5, alignItems: "flex-start" }}>
        <Box
          sx={{ flex: "none", width: 12, height: 12, mt: 0.75, borderRadius: "50%", bgcolor: toneColor[frame.coach.tone] }}
        />
        <Typography>{frame.coach.text}</Typography>
      </Card>

      <Box
        sx={{
          mt: 1.5,
          display: "grid",
          gap: 1.25,
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 170px), 1fr))",
        }}
      >
        {frame.readouts.map((r) => (
          <Card key={r.label} variant="outlined" sx={{ px: 1.75, py: 1.5 }}>
            <Typography variant="body2" color="text.secondary">
              {r.label}
            </Typography>
            <Typography variant="h6" component="p" sx={{ whiteSpace: "nowrap" }}>
              {r.value}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {r.detail}
            </Typography>
          </Card>
        ))}
      </Box>

      <Stack direction="row" useFlexGap spacing={2} sx={{ mt: 1.5, flexWrap: "wrap" }}>
        <LegendItem color="var(--rs-warn)">Near the limit</LegendItem>
        <LegendItem color="var(--rs-bad)">Locked out, no travel left</LegendItem>
        <LegendItem color="var(--rs-ink)" thin>
          Gravity line through the BB
        </LegendItem>
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 2, mb: 4 }}>
        {note}
      </Typography>
    </Box>
  );
};

const LegendItem = ({ color, thin, children }: { color: string; thin?: boolean; children: React.ReactNode }) => (
  <Typography variant="body2" color="text.secondary" sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
    <Box component="span" sx={{ width: 18, height: thin ? 2 : 4, borderRadius: 1, bgcolor: color }} />
    {children}
  </Typography>
);
