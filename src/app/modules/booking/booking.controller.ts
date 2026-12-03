import type { Request, Response } from "express";
import { sendResponse } from "../../utils/sendResponse.js";
import { bookingService } from "./booking.service.js";

const createBooking = async (req: Request, res: Response): Promise<void> => {
  const booking = await bookingService.createBooking(req.user!.id, req.body);
  sendResponse(res, 201, "Tickets booked successfully", booking);
};

const getUserBookings = async (req: Request, res: Response): Promise<void> => {
  const bookings = await bookingService.getUserBookings(req.user!.id);
  sendResponse(res, 200, "Bookings retrieved successfully", bookings);
};

const cancelBooking = async (req: Request, res: Response): Promise<void> => {
  const booking = await bookingService.cancelBooking(Number(req.params.id), req.user!.id);
  sendResponse(res, 200, "Booking cancelled successfully", booking);
};

export const bookingController = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
