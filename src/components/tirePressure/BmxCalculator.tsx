import { Card, CardContent, Grid, Stack, Typography } from "@mui/material";
import { FormProvider, useForm } from "react-hook-form";
import { toOptions } from "../../libs/utils";
import {
  bmxRidingStyleLabels,
  bmxWheelSizeLabels,
  defaultBmxTirePressureInput,
  type BmxTirePressureInput
} from "../../types/bmxTirePressure";
import { SelectController } from "../controllers/Select.controller";
import { BmxResults } from "./BmxResults";
import { NumberField } from "./NumberField";
import { SectionLabel } from "./SectionLabel";

const ridingStyleOptions = toOptions(bmxRidingStyleLabels);
const wheelSizeOptions = toOptions(bmxWheelSizeLabels);

export const BmxCalculator = () => {
  const methods = useForm<BmxTirePressureInput>({
    defaultValues: defaultBmxTirePressureInput,
    mode: "onChange",
  });
  const { control } = methods;

  return (
    <FormProvider {...methods}>
      <Typography color="text.secondary" sx={{ maxWidth: 640, mb: 3 }}>
        A starting point for BMX tire pressure. Results update as you type.
      </Typography>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, md: 5 }}>
          <Card variant="outlined">
            <CardContent>
              <Stack spacing={2.5}>
                <SectionLabel>Rider</SectionLabel>
                <NumberField<BmxTirePressureInput> name="riderWeight" label="Rider weight" unit="lb" min={40} max={350}
                  helperText="Include gear" />

                <SectionLabel>Riding &amp; wheels</SectionLabel>
                <SelectController name="ridingStyle" control={control} label="Riding style" options={ridingStyleOptions} />
                <SelectController name="wheelSize" control={control} label="Wheel size" options={wheelSizeOptions} />
                {/* step 0.05 so common BMX sizes like 1.95 and 2.35 are valid */}
                <Stack direction="row" spacing={2}>
                  <NumberField<BmxTirePressureInput> name="frontTireWidth" label="Front tire" unit="in" min={1.0} max={2.6} step={0.05} />
                  <NumberField<BmxTirePressureInput> name="rearTireWidth" label="Rear tire" unit="in" min={1.0} max={2.6} step={0.05} />
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 7 }}>
          <BmxResults />
        </Grid>
      </Grid>
    </FormProvider>
  );
};
