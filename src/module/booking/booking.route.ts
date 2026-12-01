import { Router } from "express";
import { auth } from "../../middleware/auth";
import { bookingControllers } from "./booking.controller";

const router = Router();

// post method for bookings
router.post("/bookings", auth, bookingControllers.createBookingController);
router.get("/bookings", auth, bookingControllers.getBookingsController);
router.patch(
  "/bookings/:id/cancel",
  auth,
  bookingControllers.cancelBookingController,
);

export const bookingsRouters = router;
