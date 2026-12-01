import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import type { EventCreateInput, EventUpdateInput } from "./event.interface";
import { eventsServices } from "./event.service";

const eventsCreateController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user) throw new AppError(401, "Unauthorized");
    if (req.user.role !== "organizer")
      throw new AppError(403, "Only organizers can create events");
    const event = await eventsServices.eventsCreateService(
      req.body as EventCreateInput,
      req.user.id,
    );
    return res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: event,
    });
  } catch (error) {
    return next(error);
  }
};

const eventController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const events = await eventsServices.eventService(
      typeof req.query.search === "string" ? req.query.search : undefined,
    );
    return res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: events,
    });
  } catch (error) {
    return next(error);
  }
};

const singleEventController = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const event = await eventsServices.singleEventService(req.params.id);
    return res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: event,
    });
  } catch (error) {
    return next(error);
  }
};

const updateEventController = async (
  req: Request<{ id: string }, {}, EventUpdateInput>,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user) throw new AppError(401, "Unauthorized");
    const event = await eventsServices.updateSingleEventService(
      req.params.id,
      req.body,
      req.user.id,
    );
    return res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: event,
    });
  } catch (error) {
    return next(error);
  }
};

const deleteEventController = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user) throw new AppError(401, "Unauthorized");
    await eventsServices.deleteEventService(req.params.id, req.user.id);
    return res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: null,
    });
  } catch (error) {
    return next(error);
  }
};

export const eventsControllers = {
  eventsCreateController,
  eventController,
  singleEventController,
  updateEventController,
  deleteEventController,
};
