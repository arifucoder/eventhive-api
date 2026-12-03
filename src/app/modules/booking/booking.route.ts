import { Router } from "express";
import { auth } from "../../middleware/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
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

export const bookingRoutes = router;
