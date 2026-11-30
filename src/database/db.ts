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

    CONSTRAINT total_seats_check
      CHECK (total_seats > 0),

    CONSTRAINT available_seats_check
      CHECK (
        available_seats >= 0
        AND available_seats <= total_seats
      ),

    CONSTRAINT event_price_check
      CHECK (price >= 0),

    CONSTRAINT fk_events_organizer
      FOREIGN KEY (organizer_id)
      REFERENCES users(id)
      ON DELETE RESTRICT

  );
`);

    await pool.query(`
  CREATE TABLE IF NOT EXISTS bookings(
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL,
  attendee_id INTEGER NOT NULL,
  tickets_booked INTEGER NOT NULL,
  total_price NUMERIC(10,2 ) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'confirmed',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,


  CONSTRAINT bookings_tickets_check CHECK(tickets_booked>0),

  CONSTRAINT booking_total_price_check CHECK(total_price>=0),

  CONSTRAINT bookings_status_check CHECK(status IN ('confirmed','cancelled')),

  CONSTRAINT fk_bookings_event FOREIGN KEY(event_id) REFERENCES events(id) ON DELETE CASCADE,

  CONSTRAINT fk_bookings_attendee FOREIGN KEY (attendee_id) REFERENCES users(id) ON DELETE RESTRICT


  )
  `);

    console.log("Users Table Created Successfully!");
  } catch (error) {
    console.error("Database Initialization Failed:", error);
    throw error;
  }
};
