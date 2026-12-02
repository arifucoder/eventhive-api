import type { Request, Response } from "express";
import { sendResponse } from "../../utils/sendResponse.js";
import { eventService } from "./event.service.js";

const createEvent = async (req: Request, res: Response): Promise<void> => {
  // organizer_id always comes from the verified token, never from the body
  const event = await eventService.createEvent(req.body, req.user!.id);
  sendResponse(res, 201, "Event created successfully", event);
};

const getAllEvents = async (req: Request, res: Response): Promise<void> => {
  const search = typeof req.query.search === "string" ? req.query.search.trim() : undefined;
  const events = await eventService.getAllEvents(search || undefined);
  sendResponse(res, 200, "Events retrieved successfully", events);
};

const getEventById = async (req: Request, res: Response): Promise<void> => {
  const event = await eventService.getEventById(Number(req.params.id));
  sendResponse(res, 200, "Event retrieved successfully", event);
};

export const eventController = {
  createEvent,
  getAllEvents,
  getEventById,
};
