import { Router } from "express";
import { auth } from "../../middleware/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import { idParamSchema } from "../../utils/commonValidation.js";
import { eventController } from "./event.controller.js";
import { createEventSchema, searchEventQuerySchema } from "./event.validation.js";

const router = Router();

router.post(
  "/",
  auth("organizer"),
  validate({ body: createEventSchema }),
  eventController.createEvent,
);

router.get("/", validate({ query: searchEventQuerySchema }), eventController.getAllEvents);

router.get("/:id", validate({ params: idParamSchema }), eventController.getEventById);

export const eventRoutes = router;
