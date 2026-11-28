import { Pool } from "pg";
import config from "../config";

export const pool = new Pool({
  connectionString: config.dataBaseUrl,
});

// Handle Unexpected Database Errors
pool.on("error", (error) => {
  console.error("Unexpected Database Error:", error);
});

// Create Users Table
export const initDataBase = async (): Promise<void> => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,

        name VARCHAR(255) NOT NULL,

        email VARCHAR(255) UNIQUE NOT NULL,

        password VARCHAR(255) NOT NULL,

        role VARCHAR(20) NOT NULL DEFAULT 'attendee',

        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

        CONSTRAINT user_role_check
          CHECK (role IN ('attendee', 'organizer'))
      );
    `);

    console.log("Users Table Created Successfully!");
  } catch (error) {
    console.error("Database Initialization Failed:", error);
    throw error;
  }
};
