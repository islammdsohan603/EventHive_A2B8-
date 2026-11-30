import type { NextFunction, Request, Response } from "express";
import Jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config";
import { pool } from "../database/db";

export const auth = async (req: Request, res: Response, next: NextFunction) => {
  const token = req.headers.authorization;
  if (!token) {
    res.status(401).json({
      success: false,
      message: "Unauthorized access!!",
    });
  }

  const decode = Jwt.verify(token as string, config.jwt_secret) as JwtPayload;

  const user = await pool.query(
    `
    SELECT * FROM users WHERE email=$1
    `,
    [decode.email],
  );

   if(user.rowCount===0){
    return res.status(404).json({
      success:false,
      message:"user not found!"
    })
   }

     
   

  next();
};
