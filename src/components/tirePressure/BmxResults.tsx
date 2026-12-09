import TireRepairIcon from "@mui/icons-material/TireRepair";
import { Alert, Box, Card, CardContent, Divider, Stack, Typography } from "@mui/material";
import { useFormContext, useFormState, useWatch } from "react-hook-form";
import { calculateBmxTirePressure } from "../../libs/bmxTirePressure";
import type { BmxTirePressureInput } from "../../types/bmxTirePressure";
import { PressureReadout } from "./PressureReadout";

export const BmxResults = () => {
  const { control } = useFormContext<BmxTirePressureInput>();
  const values = useWatch({ control }) as BmxTirePressureInput;
  const { isValid } = useFormState({ control });

  if (!isValid) {
    return (
      <Card variant="outlined" sx={{ height: "100%" }}>
        <CardContent>
          <Alert severity="info">Fix the highlighted fields to see your pressure.</Alert>
        </CardContent>
      </Card>
    );
  }

  const { pressure, limitedToRange } = calculateBmxTirePressure(values);

  return (
    <Card
      variant="outlined"
      sx={{ bgcolor: (theme) => theme.alpha(theme.palette.primary.main, 0.06) }}
    >
      <CardContent>
        <Stack spacing={3}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            <TireRepairIcon sx={{ color: "primary.main" }} />
            <Typography variant="h5" component="h2">Starting pressures</Typography>
          </Stack>

          <Stack direction="row" spacing={2}>
            <PressureReadout label="Front" psi={pressure.front} />
            <PressureReadout label="Rear" psi={pressure.rear} />
          </Stack>

          {limitedToRange && (
            <Alert severity="warning">
              A value hit the calculator's safe range. Double-check your inputs, and check the
              maximum printed on your tire. Some BMX tires are only rated to 65 psi.
            </Alert>
          )}

          <Divider />

          <Box>
            <Typography variant="subtitle2" gutterBottom>Dialing it in</Typography>
            <Typography variant="body2" color="text.secondary">
              Treat this as a starting point. Adjust a few psi at a time until the bike feels
              right for how you ride. Check pressure with a gauge before every session, and never
              go above the maximum printed on your tire or rim.
            </Typography>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
};
