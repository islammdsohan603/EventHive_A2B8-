import type { NextFunction, Request, Response } from "express";
import { eventsServices } from "./event.service";

const eventsCreateController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const event = await eventsServices.eventsCreateService(req.body);

    return res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: event,
    });
  } catch (error) {
    console.error("Event Creation Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// events get controllers

const eventController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const event = await eventsServices.eventService();

    return res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: [event],
    });
  } catch (error) {
    console.error("Event Creation Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const eventsControllers = {
  eventsCreateController,
  eventController,
};
