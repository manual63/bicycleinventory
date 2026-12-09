import { InputAdornment, TextField } from "@mui/material";
import { useFormContext, type FieldValues, type Path } from "react-hook-form";

// Only the keys of T whose value is a number.
type NumericField<T> = {
  [K in keyof T]: T[K] extends number ? K : never;
}[keyof T];

type NumberFieldProps<T extends FieldValues> = {
  name: NoInfer<NumericField<T> & Path<T>>;
  label: string;
  unit: string;
  min: number;
  max: number;
  step?: number;
  helperText?: string;
};

// T can't be inferred from `name` (TS can't work backwards from a filtered key to the
// object type), so callers pass it explicitly: <NumberField<MyFormValues> name="..." />.
// The `never` default turns a forgotten type argument into a compile error instead of
// silently accepting any string.
export const NumberField = <T extends FieldValues = never>({
  name, label, unit, min, max, step = 1, helperText,
}: NumberFieldProps<T>) => {
  const { register, getFieldState, formState } = useFormContext<T>();
  const { ref, ...field } = register(name, {
    valueAsNumber: true,
    validate: (value) => !Number.isNaN(value) || `${label} is required`,
    min: { value: min, message: `Minimum is ${min} ${unit}` },
    max: { value: max, message: `Maximum is ${max} ${unit}` },
  });
  // Passing formState subscribes this field to error updates.
  const { error } = getFieldState(name, formState);

  return (
    <TextField
      {...field}
      inputRef={ref}
      label={label}
      type="number"
      fullWidth
      error={!!error}
      helperText={error?.message ?? helperText}
      slotProps={{
        input: { endAdornment: <InputAdornment position="end">{unit}</InputAdornment> },
        htmlInput: { step, min, max },
      }}
    />
  );
};
