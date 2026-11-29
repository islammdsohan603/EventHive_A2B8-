import { Router } from "express";
import { eventsControllers } from "./event.controller";

const router = Router();

router.post("/events", eventsControllers.eventsCreateController);

export const eventRouter = router;
