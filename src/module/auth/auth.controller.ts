import type { NextFunction, Request, Response } from "express";
import {
  loginService,
  logoutService,
  refreshTokenService,
  signUpService,
} from "./auth.service";

const getRefreshToken = (req: Request) => {
  const cookie = req.headers.cookie;
  if (cookie) {
    const refreshCookie = cookie
      .split(";")
      .map((item) => item.trim())
      .find((item) => item.startsWith("refreshToken="));
    if (refreshCookie) {
      return decodeURIComponent(refreshCookie.slice("refreshToken=".length));
    }
  }

  const body = req.body as { refreshToken?: unknown } | undefined;
  return typeof body?.refreshToken === "string" ? body.refreshToken : undefined;
};

const getRefreshCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production"
    ? ("none" as const)
    : ("lax" as const),
  path: "/api/v1/auth",
  maxAge: 3 * 24 * 60 * 60 * 1000,
});

export const SignUpController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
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

export const loginController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await loginService(req.body);

    const { refreshToken } = result;

    res.cookie("refreshToken", refreshToken, getRefreshCookieOptions());

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        token: result.token,
        user: result.user,
      },
    });
  } catch (error) {
    return next(error);
  }
};


export const generateTokenController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const refreshToken = getRefreshToken(req);
    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: "Refresh token is missing",
      });
    }

    const result = await refreshTokenService(refreshToken);
    res.cookie("refreshToken", result.refreshToken, getRefreshCookieOptions());

    return res.status(200).json({
      success: true,
      message: "Access token refreshed successfully",
      data: {
        token: result.token,
        user: result.user,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const logoutController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const refreshToken = getRefreshToken(req);
    if (refreshToken) {
      await logoutService(refreshToken);
    }

    res.clearCookie("refreshToken", getRefreshCookieOptions());
    return res.status(200).json({
      success: true,
      message: "Logout successful",
      data: null,
    });
  } catch (error) {
    return next(error);
  }
};

