import { Typography } from "@mui/material";
import type { ReactNode } from "react";

// Small overline heading that groups form fields. Shared by every calculator tab.
export const SectionLabel = ({ children }: { children: ReactNode }) => (
  <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1 }}>
    {children}
  </Typography>
);
