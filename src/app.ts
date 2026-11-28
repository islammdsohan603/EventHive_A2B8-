import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import { authRouter } from "./module/auth/auth.route";
const app: Application = express();

app.use(express.json());

// Middleware
app.use(express.json());

app.get("/", (req: Request, res: Response) => {
  return res.status(200).json({
    success: true,
    message: "Server is Connected Successfully!",
  });
});

// routes
app.use("/api/v1/auth", authRouter);

export default app;
