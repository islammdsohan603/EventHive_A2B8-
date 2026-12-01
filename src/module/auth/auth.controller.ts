import type { NextFunction, Request, Response } from "express";
import { loginService, signUpService } from "./auth.service";

export const SignUpController = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const createdUser = await signUpService(req.body);

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: createdUser,
    });
  } catch (error) {
    return next(error);
  }
};

export const loginController = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await loginService(req.body);
    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};
