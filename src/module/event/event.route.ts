import { Router } from "express";

import { eventsControllers } from "./event.controller";

import { auth } from "../../middleware/auth";

const router = Router();

// Create Event - Organizer Only
router.post("/events", auth, eventsControllers.eventsCreateController);

// Get All Events - Public
router.get("/events", eventsControllers.eventController);

// Get Single Event - Public
router.get("/events/:id", eventsControllers.singleEventController);

// Update Event - Authentication Required
router.patch("/events/:id", auth, eventsControllers.updateEventController);

// Delete Event - Authentication Required
router.delete("/events/:id", auth, eventsControllers.deleteEventController);

export const eventRouter = router;
