import { Router } from "express";
import { eventsControllers } from "./event.controller";

const router = Router();
// events post method
router.post("/events", eventsControllers.eventsCreateController);
// events get method
router.get("/events", eventsControllers.eventController);

export const eventRouter = router;
