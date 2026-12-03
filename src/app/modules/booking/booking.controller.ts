import type { Request, Response } from "express";
import { sendResponse } from "../../utils/sendResponse.js";
import { bookingService } from "./booking.service.js";

const createBooking = async (req: Request, res: Response): Promise<void> => {
  const booking = await bookingService.createBooking(req.user!.id, req.body);
  sendResponse(res, 201, "Tickets booked successfully", booking);
};

export const bookingController = {
  createBooking,
};
