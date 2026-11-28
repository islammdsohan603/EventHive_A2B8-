import type { Request, Response } from "express";
import { loginService, signUpService } from "./auth.service";

export const SignUpController = async (req: Request, res: Response) => {
  try {
    const createdUser = await signUpService(req.body);

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: createdUser,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "User registered failed!",
    });
  }
};

export const loginController = async (req: Request, res: Response) => {
  try {
    const result = await loginService(req.body);
    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        user: result,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};
