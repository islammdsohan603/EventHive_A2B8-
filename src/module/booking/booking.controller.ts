import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import type { BookingCreateInput } from "./booking.interface";
import { bookingServices } from "./booking.service";

const createBookingController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user) throw new AppError(401, "Unauthorized");
    const booking = await bookingServices.createBookingService(
      req.body as BookingCreateInput,
      req.user.id,
    );
    return res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: booking,
    });
  } catch (error) {
    return next(error);
  }
};

const getBookingsController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user) throw new AppError(401, "Unauthorized");
    const bookings = await bookingServices.getBookingsService(req.user.id);
    return res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: bookings,
    });
  } catch (error) {
    return next(error);
  }
};

const cancelBookingController = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user) throw new AppError(401, "Unauthorized");
    const booking = await bookingServices.cancelBookingService(
      req.params.id,
      req.user.id,
    );
    return res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: booking,
    });
  } catch (error) {
    return next(error);
  }
};

export const bookingControllers = {
  createBookingController,
  getBookingsController,
  cancelBookingController,
};
