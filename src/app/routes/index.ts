import { Router } from "express";
import { authRoutes } from "../modules/auth/auth.route.js";
import { bookingRoutes } from "../modules/booking/booking.route.js";
import { eventRoutes } from "../modules/event/event.route.js";

const router = Router();

const moduleRoutes = [
  { path: "/auth", route: authRoutes },
  { path: "/events", route: eventRoutes },
  { path: "/bookings", route: bookingRoutes },
];

moduleRoutes.forEach(({ path, route }) => router.use(path, route));

export default router;
