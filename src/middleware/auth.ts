import type { NextFunction, Request, Response } from "express";
import Jwt from "jsonwebtoken";
import config from "../config";

export const auth = (req: Request, res: Response, next: NextFunction) => {
  const token = req.headers.authorization;
  if (!token) {
    res.status(401).json({
      success: false,
      message: "Unauthorized access!!",
    });
  }

  const decode = Jwt.verify(token as string, config.jwt_secret as string);

  next();
};
