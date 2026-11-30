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
    // Step 1: Check Authentication
    if (!req.user) {
      throw new AppError(401, "Unauthorized. Please login first.");
    }

    // Step 2: Check Organizer Role
    if (req.user.role !== "organizer") {
      throw new AppError(403, "Only organizers can create events.");
    }

    // Step 3: Get Organizer ID from JWT
    const organizerId = req.user.id;

    // Step 4: Call Service
    const event = await eventsServices.eventsCreateService(
      req.body as EventCreateInput,
      organizerId,
    );

    // Step 5: Send Response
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

//all events get controllers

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

// single events data get

const singleEventController = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;
    const singleEvent = await eventsServices.singleEventService(id);

    return res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: singleEvent,
    });
  } catch (error) {
    console.error("Event Creation Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// update events data

const updateEventController = async (
  req: Request<{ id: string }, {}, EventUpdateInput>,
  res: Response,
) => {
  try {
    const { id } = req.params;

    const updatedEvent = await eventsServices.updateSingleEventService(
      id,
      req.body,
    );

    if (!updatedEvent) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: updatedEvent,
    });
  } catch (error) {
    console.error("Event Update Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

const deleteEventController = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;
    const deletedEvent = await eventsServices.deleteEventService(id);

    // Check Event Exists
    if (!deletedEvent) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: deletedEvent,
    });
  } catch (error) {
    console.error("Event Update Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const eventsControllers = {
  eventsCreateController,
  eventController,
  singleEventController,
  updateEventController,
  deleteEventController,
};
