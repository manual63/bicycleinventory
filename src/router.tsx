import { createBrowserRouter, Navigate } from "react-router";
import { WelcomePage } from "./pages/WelcomePage";
import { BikesPage } from "./pages/BikesPage";
import { PageNotFound } from "./pages/PageNotFound";
import { RootLayout } from "./layouts/RootLayout";
import { TirePressurePage } from "./pages/TirePressurePage";
import { BikeDetailPage } from "./pages/BikeDetailPage";
import { RidingSkillsPage } from "./pages/RidingSkillsPage";
import { RIDING_SKILLS } from "./pages/ridingSkills/skills";

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { index: true, element: <WelcomePage /> },
      { path: "bikes", element: <BikesPage /> },
      { path: "bikes/:bikeId", element: <BikeDetailPage /> },
      { path: "tire-pressure", element: <TirePressurePage /> },
      {
        path: "riding-skills",
        element: <RidingSkillsPage />,
        children: [
          { index: true, element: <Navigate to={RIDING_SKILLS[0].slug} replace /> },
          ...RIDING_SKILLS.map(({ slug, Page }) => ({ path: slug, element: <Page /> })),
        ],
      },
      { path: "*", element: <PageNotFound /> },
    ],
  },
]);
