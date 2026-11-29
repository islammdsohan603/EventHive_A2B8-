import { Router } from "express";
import { eventsControllers } from "./event.controller";

const router = Router();
// events post method
router.post("/events", eventsControllers.eventsCreateController);
//all events get method
router.get("/events", eventsControllers.eventController);
// events single event by id
router.get("/events/:id", eventsControllers.singleEventController);
// update events
router.put("/events/:id", eventsControllers.updateEventController);
// delet method
router.delete("/events/:id",eventsControllers.deleteEventController)
export const eventRouter = router;
