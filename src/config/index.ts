import dotenv from "dotenv";
import type { SignOptions } from "jsonwebtoken";
import path from "node:path";

dotenv.config({
  path: path.join(process.cwd(), ".env"),
});

const port = Number(process.env.PORT || 5000);

const dataBaseUrl = process.env.DATABASE_URL as string;

const jwt_secret = process.env.JWT_SECRET as string;
const jwt_expires_in = (process.env.JWT_EXPIRES_IN ||
  "15m") as SignOptions["expiresIn"];
const refreshToken_secret =
  process.env.REFRESH_TOKEN_SECRET || `${jwt_secret}:refresh-token`;
const refreshToken_expires_in = (process.env.REFRESH_TOKEN_EXPIRES_IN ||
  "3d") as SignOptions["expiresIn"];

if (!jwt_secret) {
  throw new Error("jwt secret not found!");
}

if (!dataBaseUrl) {
  throw new Error("DATABASE_URL is missing in .env file");
}

const config = {
  port,
  dataBaseUrl,
  jwt_secret,
  jwt_expires_in,
  refreshToken_secret,
  refreshToken_expires_in,
};

export default config;
