import dotenv from "dotenv";
import path from "node:path";

dotenv.config({
  path: path.join(process.cwd(), ".env"),
});

const port = Number(process.env.PORT || 5000);

const dataBaseUrl = process.env.DATABASE_URL;

if (!dataBaseUrl) {
  throw new Error("DATABASE_URL is missing in .env file");
}

const config = {
  port,
  dataBaseUrl,
};

export default config;
