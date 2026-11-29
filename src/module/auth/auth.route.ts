import { Router } from "express";
import { loginController, SignUpController } from "./auth.controller";

const router = Router();

// user registration
router.post("/signup", SignUpController);
// user login
router.post("/login", loginController);

export const authRouter = router;
