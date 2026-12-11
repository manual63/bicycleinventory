import { Grid, Stack, Typography } from "@mui/material";
import { Outlet } from "react-router";
import { SkillNav } from "../components/ridingSkills/SkillNav";

/** Layout route: skill menu on the left, the selected skill's diagram (child route) on the right. */
export const RidingSkillsPage = () => (
  <>
    <Stack spacing={1} sx={{ my: 3 }}>
      <Typography variant="h3" component="h1">
        Riding Skills
      </Typography>
      <Typography color="text.secondary" sx={{ maxWidth: 640 }}>
        Interactive diagrams of mountain bike technique. Scrub the slider or press play, and switch to Passenger to see
        what happens when a rider stays stiff.
      </Typography>
    </Stack>
    <Grid container spacing={4}>
      <Grid size={{ xs: 12, md: 4 }}>
        <SkillNav />
      </Grid>
      <Grid size={{ xs: 12, md: 8 }}>
        <Outlet />
      </Grid>
    </Grid>
  </>
);
