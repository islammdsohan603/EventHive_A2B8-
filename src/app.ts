import cors from "cors";
import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import globalErrorHandler from "./middleware/globalErrorHandler";
import { authRouter } from "./module/auth/auth.route";
import { bookingsRouters } from "./module/booking/booking.route";
import { eventRouter } from "./module/event/event.route";
const app: Application = express();

// Middleware
app.use(express.json());
const corsOptions = {
  origin: [
    "http://localhost:3000",
    "http://localhost:5000",
    "http://localhost:5173",
    "http://localhost:8000",
    ...(process.env.FRONTEND_URL ? [process.env.FRONTEND_URL] : []),
  ],
  credentials: true,
  optionsSuccessStatus: 200,
};
app.use(cors(corsOptions));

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

// Global Error Handler

app.use(globalErrorHandler);

export default app;
