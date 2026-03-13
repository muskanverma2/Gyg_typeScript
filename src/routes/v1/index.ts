import express from "express";
const router = express.Router();

import productRoute from "./product.routes";
import gygAvailabilityRoute from "./gygAvailability.route";
import availabilityRoute from "./availability.route";
import recurrenceRoute from "./recurrence.route";

const defaultRoutes = [
  {
    path: "/product",
    route: productRoute,
  },
  {
    path: "/gygAvailability",
    route: gygAvailabilityRoute,
  },
  {
    path: "/availability",
    route: availabilityRoute,
  },
  {
    path: "/recurrence",
    route: recurrenceRoute,
  },
];

defaultRoutes.forEach((route) => {
  router.use(route.path, route.route);
});

export default router;
