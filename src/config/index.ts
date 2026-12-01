import dotenv from "dotenv";
import path from "node:path";
import type { SignOptions } from "jsonwebtoken";

dotenv.config({
  path: path.join(process.cwd(), ".env"),
});

const port = Number(process.env.PORT || 5000);

const dataBaseUrl = process.env.DATABASE_URL as string;

const jwt_secret = process.env.JWT_SECRET as string;
const jwt_expires_in = (process.env.JWT_EXPIRES_IN || "7d") as SignOptions["expiresIn"];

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
};

export default config;
