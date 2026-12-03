import { Router } from "express";
import { auth } from "../../middleware/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import { idParamSchema } from "../../utils/commonValidation.js";
import { bookingController } from "./booking.controller.js";
import { createBookingSchema } from "./booking.validation.js";

const router = Router();

router.post(
  "/",
  auth("attendee", "organizer"),
  validate({ body: createBookingSchema }),
  bookingController.createBooking,
);

// only the logged-in user's own bookings, newest first
router.get("/", auth(), bookingController.getUserBookings);

// owner only: 404 -> 403 -> 409 -> 400 checks happen in the service
router.patch(
  "/:id/cancel",
  auth(),
  validate({ params: idParamSchema }),
  bookingController.cancelBooking,
);

export const bookingRoutes = router;
