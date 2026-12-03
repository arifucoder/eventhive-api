import { Router } from "express";
import { auth } from "../../middleware/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import { idParamSchema } from "../../utils/commonValidation.js";
import { eventController } from "./event.controller.js";
import {
  createEventSchema,
  searchEventQuerySchema,
  updateEventSchema,
} from "./event.validation.js";

const router = Router();

router.post(
  "/",
  auth("organizer"),
  validate({ body: createEventSchema }),
  eventController.createEvent,
);

router.get("/", validate({ query: searchEventQuerySchema }), eventController.getAllEvents);

router.get("/:id", validate({ params: idParamSchema }), eventController.getEventById);

// any logged-in user may call these; the service returns
// 404 if the event doesn't exist, then 403 if the caller isn't its organizer
router.patch(
  "/:id",
  auth(),
  validate({ params: idParamSchema, body: updateEventSchema }),
  eventController.updateEvent,
);

router.delete(
  "/:id",
  auth(),
  validate({ params: idParamSchema }),
  eventController.deleteEvent,
);

export const eventRoutes = router;
