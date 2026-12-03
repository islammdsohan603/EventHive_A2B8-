import { Router } from "express";
import {
  generateTokenController,
  loginController,
  logoutController,
  SignUpController,
} from "./auth.controller";

const router = Router();

// user registration
router.post("/signup", SignUpController);
// user login
router.post("/login", loginController);
router.post("/refresh-token", generateTokenController);
router.post("/logout", logoutController);

export const authRouter = router;
