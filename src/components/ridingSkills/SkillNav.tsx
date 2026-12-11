import { Box, List, ListItemButton, ListItemText, ListSubheader, MenuItem, TextField } from "@mui/material";
import { NavLink, useMatch, useNavigate } from "react-router";
import { RIDING_SKILLS, SKILL_GROUPS } from "../../pages/ridingSkills/skills";

const BASE = "/riding-skills";

/** Side menu on desktop, a dropdown on mobile. Both read the current skill from the URL. */
export const SkillNav = () => {
  const navigate = useNavigate();
  const match = useMatch(`${BASE}/:slug`);
  const current = match?.params.slug ?? "";

  return (
    <>
      <TextField
        select
        fullWidth
        label="Skill"
        value={RIDING_SKILLS.some((s) => s.slug === current) ? current : ""}
        onChange={(e) => navigate(`${BASE}/${e.target.value}`)}
        sx={{ display: { xs: "flex", md: "none" }, mb: 2 }}
      >
        {SKILL_GROUPS.flatMap((group) => [
          <ListSubheader key={group}>{group}</ListSubheader>,
          ...RIDING_SKILLS.filter((s) => s.group === group).map((s) => (
            <MenuItem key={s.slug} value={s.slug}>
              {s.label}
            </MenuItem>
          )),
        ])}
      </TextField>

      <Box component="nav" aria-label="Riding skills" sx={{ display: { xs: "none", md: "block" }, position: "sticky", top: 80 }}>
        <List dense disablePadding>
          {SKILL_GROUPS.map((group) => (
            <li key={group}>
              <ul style={{ padding: 0 }}>
                <ListSubheader sx={{ bgcolor: "transparent", position: "static" }}>{group}</ListSubheader>
                {RIDING_SKILLS.filter((s) => s.group === group).map((s) => (
                  <ListItemButton
                    key={s.slug}
                    component={NavLink}
                    to={`${BASE}/${s.slug}`}
                    sx={{
                      borderRadius: 1,
                      "&.active": { bgcolor: "action.selected", "& .MuiListItemText-primary": { fontWeight: 600 } },
                    }}
                  >
                    <ListItemText primary={s.label} />
                  </ListItemButton>
                ))}
              </ul>
            </li>
          ))}
        </List>
      </Box>
    </>
  );
};
