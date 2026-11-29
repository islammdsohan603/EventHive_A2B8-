import { pool } from "../../database/db";
import type { EventCreateInput } from "./event.interface";

const eventsCreateService = async (payload: EventCreateInput) => {
  const { title, description, category, date, location, total_seats, price } =
    payload;

  const result = await pool.query(
    `
      INSERT INTO events (
        title,
        description,
        category,
        date,
        location,
        total_seats,
        available_seats,
        price
      )
      VALUES ($1, $2, $3, $4, $5, $6, $6, $7)
      RETURNING *
    `,
    [title, description, category, date, location, total_seats, price],
  );

  return result.rows[0];
};

// event get

const eventService = async () => {


  const singleEvents=await pool.query(`
    SELECT * FROM events
    `)

    return singleEvents.rows[0]


};

export const eventsServices = {
  eventsCreateService,
  eventService,
};
