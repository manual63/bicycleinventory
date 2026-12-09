import { createBrowserRouter, Navigate } from "react-router";
import { BmxCalculator } from "./components/tirePressure/BmxCalculator";
import { MtbCalculator } from "./components/tirePressure/MtbCalculator";
import { WelcomePage } from "./pages/WelcomePage";
import { BikesPage } from "./pages/BikesPage";
import { PageNotFound } from "./pages/PageNotFound";
import { RootLayout } from "./layouts/RootLayout";
import { TirePressurePage } from "./pages/TirePressurePage";
import { BikeDetailPage } from "./pages/BikeDetailPage";

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { index: true, element: <WelcomePage /> },
      { path: "bikes", element: <BikesPage /> },
      { path: "bikes/:bikeId", element: <BikeDetailPage /> },
      {
        path: "tire-pressure",
        element: <TirePressurePage />,
        children: [
          // Old links to /tire-pressure land on MTB; `replace` keeps Back from bouncing here.
          { index: true, element: <Navigate to="mtb" replace /> },
          { path: "mtb", element: <MtbCalculator /> },
          { path: "bmx", element: <BmxCalculator /> },
        ],
      },
      { path: "*", element: <PageNotFound /> },
    ],
  },
]);
