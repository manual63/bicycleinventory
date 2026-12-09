import { Box, Stack, Tab, Tabs, Typography } from "@mui/material";
import { Link, Outlet, useMatch } from "react-router";

// Each tab is a child route, so every calculator has its own URL.
// To add a tab: add an entry here and a matching child route in router.tsx.
const disciplineTabs = [
  { value: "mtb", label: "MTB" },
  { value: "bmx", label: "BMX" },
] as const;

type Discipline = typeof disciplineTabs[number]["value"];

const isDiscipline = (value: string | undefined): value is Discipline =>
  disciplineTabs.some((tab) => tab.value === value);

export const TirePressurePage = () => {
  const match = useMatch("/tire-pressure/:discipline");
  const discipline = match?.params.discipline;
  // MUI Tabs wants `false` (no tab selected) rather than an unknown value.
  const activeTab = isDiscipline(discipline) ? discipline : false;

  return (
    <Stack spacing={3} sx={{ my: 3 }}>
      <Typography variant="h3" component="h1">Tire Pressure Calculator</Typography>

      <Box sx={{ borderBottom: 1, borderColor: "divider" }}>
        <Tabs value={activeTab} variant="scrollable" allowScrollButtonsMobile>
          {disciplineTabs.map((tab) => (
            <Tab key={tab.value} value={tab.value} label={tab.label} component={Link} to={tab.value} />
          ))}
        </Tabs>
      </Box>

      <Box>
        <Outlet />
      </Box>
    </Stack>
  );
};
