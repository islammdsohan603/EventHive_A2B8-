import { Router } from "express";
import { SignUpController } from "./auth.controller";

const router = Router();

router.post("/signup",SignUpController);

export const authRouter = router;
