import { pool } from "../../database/db";
import { AppError } from "../../utils/AppError";
import type { EventCreateInput, EventUpdateInput } from "./event.interface";

// Create Event
// Create Event
const eventsCreateService = async (
  payload: EventCreateInput,
  organizerId: number,
) => {
  const { title, description, category, date, location, total_seats, price } =
    payload;

  // Basic Validation
  if (
    !title?.trim() ||
    !description?.trim() ||
    !category?.trim() ||
    !date ||
    !location?.trim()
  ) {
    throw new AppError(400, "All event fields are required");
  }

  if (!Number.isInteger(total_seats) || total_seats <= 0) {
    throw new AppError(400, "Total seats must be greater than 0");
  }

  if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
    throw new AppError(400, "Price must be 0 or greater");
  }

  // Insert Event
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
        price,
        organizer_id
      )
      VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)

      RETURNING
        id,
        title,
        description,
        category,
        date,
        location,
        total_seats,
        available_seats,
        price,
        organizer_id,
        created_at,
        updated_at
    `,
    [
      title.trim(),
      description.trim(),
      category.trim(),
      date,
      location.trim(),
      total_seats,
      price,
      organizerId,
    ],
  );

  return result.rows[0];
};

// Get All Events
const eventService = async () => {
  const result = await pool.query(`
    SELECT * FROM events
    ORDER BY created_at DESC
  `);

  return result.rows;
};

// Get Single Event
const singleEventService = async (id: string) => {
  const result = await pool.query(
    `
      SELECT * FROM events
      WHERE id = $1
    `,
    [id],
  );

  return result.rows[0] ?? null;
};

// Update Single Event
const updateSingleEventService = async (
  id: string,
  payload: EventUpdateInput,
) => {
  const { title, description, category, date, location, total_seats, price } =
    payload;

  const result = await pool.query(
    `
      UPDATE events
      SET
        title = COALESCE($2, title),
        description = COALESCE($3, description),
        category = COALESCE($4, category),
        date = COALESCE($5, date),
        location = COALESCE($6, location),
        total_seats = COALESCE($7, total_seats),

        available_seats = available_seats +
          (COALESCE($7, total_seats) - total_seats),

        price = COALESCE($8, price),
        updated_at = CURRENT_TIMESTAMP

      WHERE id = $1

      RETURNING *
    `,
    [
      id,
      title ?? null,
      description ?? null,
      category ?? null,
      date ?? null,
      location ?? null,
      total_seats ?? null,
      price ?? null,
    ],
  );

  return result.rows[0] ?? null;
};

// delete Service

const deleteEventService = async (id: string) => {
  const delet = await pool.query(
    `
  DELETE FROM events WHERE id=$1 RETURNING *
  `,
    [id],
  );

  return delet.rows[0] ?? null;
};

export const eventsServices = {
  eventsCreateService,
  eventService,
  singleEventService,
  updateSingleEventService,
  deleteEventService,
};
