import { Pool } from "pg";
import config from "../config";

export const pool = new Pool({
  connectionString: config.dataBaseUrl,
});

// Unexpected Database Error
pool.on("error", (error) => {
  console.error("Database Error:", error);
});

// Initialize Database
export const initDataBase = async (): Promise<void> => {
  try {
    // 1. Users Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,

        role VARCHAR(20) NOT NULL DEFAULT 'attendee',

        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

        CHECK (role IN ('attendee', 'organizer'))
      );
    `);

    // 2. Events Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS events (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        category VARCHAR(100) NOT NULL,
        date TIMESTAMPTZ NOT NULL,
        location TEXT NOT NULL,

        total_seats INTEGER NOT NULL,
        available_seats INTEGER NOT NULL,
        price NUMERIC(10, 2) NOT NULL,

        organizer_id INTEGER NOT NULL,

        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

        CHECK (total_seats > 0),

        CHECK (
          available_seats >= 0
          AND available_seats <= total_seats
        ),

        CHECK (price >= 0),

        FOREIGN KEY (organizer_id)
          REFERENCES users(id)
          ON DELETE RESTRICT
      );
    `);

    // 3. Bookings Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY,

        event_id INTEGER NOT NULL,
        attendee_id INTEGER NOT NULL,

        tickets_booked INTEGER NOT NULL,
        total_price NUMERIC(10, 2) NOT NULL,

        status VARCHAR(20) NOT NULL DEFAULT 'confirmed',

        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

        CHECK (tickets_booked > 0),

        CHECK (total_price >= 0),

        CHECK (status IN ('confirmed', 'cancelled')),

        FOREIGN KEY (event_id)
          REFERENCES events(id)
          ON DELETE CASCADE,

        FOREIGN KEY (attendee_id)
          REFERENCES users(id)
          ON DELETE RESTRICT
      );
    `);

    // Automatically Update updated_at
    await pool.query(`
  CREATE OR REPLACE FUNCTION set_updated_at()
  RETURNS TRIGGER AS $$
  BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
  END;
  $$ LANGUAGE plpgsql;
`);

    // Users Trigger
    await pool.query(`
  DROP TRIGGER IF EXISTS users_updated_at ON users;

  CREATE TRIGGER users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();
`);

    // Events Trigger
    await pool.query(`
  DROP TRIGGER IF EXISTS events_updated_at ON events;

  CREATE TRIGGER events_updated_at
  BEFORE UPDATE ON events
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();
`);

    // Bookings Trigger
    await pool.query(`
  DROP TRIGGER IF EXISTS bookings_updated_at ON bookings;

  CREATE TRIGGER bookings_updated_at
  BEFORE UPDATE ON bookings
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();
`);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS refresh_sessions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL,
        token_hash VARCHAR(64) NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL,
        revoked_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id)
          REFERENCES users(id)
          ON DELETE CASCADE
      );
    `);

    await pool.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS refresh_sessions_token_hash_unique
      ON refresh_sessions(token_hash);
    `);

    await pool.query(`
      DROP TRIGGER IF EXISTS refresh_sessions_updated_at ON refresh_sessions;

      CREATE TRIGGER refresh_sessions_updated_at
      BEFORE UPDATE ON refresh_sessions
      FOR EACH ROW
      EXECUTE FUNCTION set_updated_at();
    `);

    console.log("All Database Tables Created Successfully!");
  } catch (error) {
    console.error("Database Initialization Failed:", error);
    throw error;
  }
};
