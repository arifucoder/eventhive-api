import { Router } from "express";
import { authRoutes } from "../modules/auth/auth.route.js";
import { eventRoutes } from "../modules/event/event.route.js";

const router = Router();

const moduleRoutes = [
  { path: "/auth", route: authRoutes },
  { path: "/events", route: eventRoutes },
];

moduleRoutes.forEach(({ path, route }) => router.use(path, route));

export default router;
