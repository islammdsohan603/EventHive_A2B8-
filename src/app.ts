import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import { authRouter } from "./module/auth/auth.route";
import { bookingsRouters } from "./module/booking/booking.route";
import { eventRouter } from "./module/event/event.route";
import { AppError } from "./utils/AppError";
const app: Application = express();

// Middleware
app.use(express.json());

// auth routes
app.use("/api/v1/auth", authRouter);

// events routes
app.use("/api/v1", eventRouter);

// bookings routes
app.use("/api/v1", bookingsRouters);

app.get("/", (req: Request, res: Response) => {
  return res.status(200).json({
    success: true,
    message: "Server is Connected Successfully!",
  });
});

app.use((req: Request, res: Response) => {
  return res.status(404).json({ success: false, message: "Route not found" });
});

app.use((error: unknown, req: Request, res: Response, next: Function) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
  }

  console.error("Unhandled Application Error:", error);
  return res.status(500).json({
    success: false,
    message: "Internal Server Error",
  });
});

export default app;
