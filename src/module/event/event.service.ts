import { pool } from "../../database/db";
import { AppError } from "../../utils/AppError";
import type { EventCreateInput, EventUpdateInput } from "./event.interface";

const isValidId = (id: string) => /^\d+$/.test(id) && Number(id) > 0;

const eventsCreateService = async (payload: EventCreateInput, organizerId: number) => {
  if (
    !payload ||
    typeof payload.title !== "string" ||
    typeof payload.description !== "string" ||
    typeof payload.category !== "string" ||
    typeof payload.location !== "string" ||
    !payload.title.trim() ||
    !payload.description.trim() ||
    !payload.category.trim() ||
    !payload.location.trim() ||
    !payload.date ||
    !Number.isInteger(payload.total_seats) ||
    payload.total_seats <= 0 ||
    typeof payload.price !== "number" ||
    !Number.isFinite(payload.price) ||
    payload.price < 0 ||
    Number.isNaN(Date.parse(payload.date))
  ) {
    throw new AppError(400, "Validation Error");
  }

  const result = await pool.query(
    `INSERT INTO events(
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
     RETURNING id, title, description, category, date, location, total_seats, available_seats,
       price, organizer_id, created_at, updated_at`,
    [
      payload.title.trim(),
      payload.description.trim(),
      payload.category.trim(),
      payload.date,
      payload.location.trim(),
      payload.total_seats,
      payload.price,
      organizerId,
    ],
  );
  return result.rows[0];
};

const eventService = async (search?: string) => {
  if (search?.trim()) {
    const result = await pool.query(
      `SELECT * FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC`,
      [`%${search.trim()}%`],
    );
    return result.rows;
  }
  const result = await pool.query("SELECT * FROM events ORDER BY created_at DESC");
  return result.rows;
};

const singleEventService = async (id: string) => {
  if (!isValidId(id)) throw new AppError(400, "Invalid event id");
  const result = await pool.query(
    `SELECT e.*, json_build_object('id', u.id, 'name', u.name, 'email', u.email) AS organizer
     FROM events e JOIN users u ON u.id = e.organizer_id WHERE e.id = $1`,
    [Number(id)],
  );
  if (!result.rows[0]) throw new AppError(404, "Event not found");
  return result.rows[0];
};

const findOwnedEvent = async (id: string, organizerId: number) => {
  if (!isValidId(id)) throw new AppError(400, "Invalid event id");
  const result = await pool.query("SELECT * FROM events WHERE id = $1", [Number(id)]);
  const event = result.rows[0];
  if (!event) throw new AppError(404, "Event not found");
  if (Number(event.organizer_id) !== organizerId) throw new AppError(403, "You do not own this event");
  return event;
};

const updateSingleEventService = async (
  id: string,
  payload: EventUpdateInput,
  organizerId: number,
) => {
  const event = await findOwnedEvent(id, organizerId);
  const allowedFields: (keyof EventUpdateInput)[] = [
    "title", "description", "category", "date", "location", "total_seats", "price",
  ];
  const fields = allowedFields.filter((field) => payload[field] !== undefined);
  if (fields.length === 0) throw new AppError(400, "At least one field is required");

  if (payload.total_seats !== undefined &&
      (!Number.isInteger(payload.total_seats) || payload.total_seats <= 0)) {
    throw new AppError(400, "Total seats must be greater than 0");
  }
  if (payload.price !== undefined &&
      (typeof payload.price !== "number" || !Number.isFinite(payload.price) || payload.price < 0)) {
    throw new AppError(400, "Price must be 0 or greater");
  }
  for (const field of ["title", "description", "category", "location"] as const) {
    if (payload[field] !== undefined && (!payload[field].trim())) {
      throw new AppError(400, "Validation Error");
    }
  }
  if (payload.date !== undefined && Number.isNaN(Date.parse(payload.date))) {
    throw new AppError(400, "Validation Error");
  }

  const values: unknown[] = [];
  const sets = fields.map((field) => {
    values.push(field === "title" || field === "description" || field === "category" || field === "location"
      ? (payload[field] as string).trim()
      : payload[field]);
    return `${field} = $${values.length}`;
  });
  if (payload.total_seats !== undefined) {
    const soldResult = await pool.query(
      "SELECT COALESCE(SUM(tickets_booked), 0) AS sold FROM bookings WHERE event_id = $1 AND status = 'confirmed'",
      [event.id],
    );
    const sold = Number(soldResult.rows[0].sold);
    if (payload.total_seats < sold) throw new AppError(400, "Total seats cannot be lower than tickets sold");
    values.push(payload.total_seats - sold);
    sets.push(`available_seats = $${values.length}`);
  }
  values.push(Number(id));
  const result = await pool.query(
    `UPDATE events SET ${sets.join(", ")}, updated_at = CURRENT_TIMESTAMP
     WHERE id = $${values.length}
     RETURNING *`,
    values,
  );
  return result.rows[0];
};

const deleteEventService = async (id: string, organizerId: number) => {
  const event = await findOwnedEvent(id, organizerId);
  const bookings = await pool.query(
    "SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1",
    [event.id],
  );
  if (bookings.rows.length > 0) throw new AppError(400, "Event has confirmed bookings");
  await pool.query("DELETE FROM events WHERE id = $1", [event.id]);
};

export const eventsServices = {
  eventsCreateService,
  eventService,
  singleEventService,
  updateSingleEventService,
  deleteEventService,
};
