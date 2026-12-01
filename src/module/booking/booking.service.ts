import { pool } from "../../database/db";
import { AppError } from "../../utils/AppError";
import type { BookingCreateInput } from "./booking.interface";

const validId = (id: string) => /^\d+$/.test(id) && Number(id) > 0;

const createBookingService = async (
  payload: BookingCreateInput,
  attendeeId: number,
) => {
  if (
    !payload ||
    !Number.isInteger(payload.event_id) ||
    payload.event_id <= 0 ||
    !Number.isInteger(payload.tickets_booked) ||
    payload.tickets_booked <= 0
  ) {
    throw new AppError(400, "Validation Error");
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const eventResult = await client.query(
      "SELECT id, organizer_id, date, available_seats, price FROM events WHERE id = $1 FOR UPDATE",
      [payload.event_id],
    );
    const event = eventResult.rows[0];
    if (!event) throw new AppError(404, "Event not found");
    if (Number(event.organizer_id) === attendeeId) {
      throw new AppError(403, "Organizers cannot book their own events");
    }
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(
        400,
        "Cannot book tickets for an event that has already passed",
      );
    }
    if (Number(event.available_seats) < payload.tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    await client.query(
      "UPDATE events SET available_seats = available_seats - $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
      [payload.tickets_booked, payload.event_id],
    );

    const bookingResult = await client.query(
      `
    INSERT INTO bookings (
      event_id,
      attendee_id,
      tickets_booked,
      total_price
    )
    VALUES (
      $1,
      $2,
      $3,
      ($4::NUMERIC * $3::INTEGER)::NUMERIC(10, 2)
    )
    RETURNING
      id,
      event_id,
      attendee_id,
      tickets_booked,
      total_price,
      status,
      created_at,
      updated_at
  `,
      [payload.event_id, attendeeId, payload.tickets_booked, event.price],
    );

    await client.query("COMMIT");
    return bookingResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const getBookingsService = async (attendeeId: number) => {
  const result = await pool.query(
    `SELECT b.id, json_build_object(
       'id', e.id, 'title', e.title, 'date', e.date, 'location', e.location
     ) AS event, b.tickets_booked, b.total_price, b.status, b.created_at
     FROM bookings b JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1 ORDER BY b.created_at DESC`,
    [attendeeId],
  );
  return result.rows;
};

const cancelBookingService = async (id: string, attendeeId: number) => {
  if (!validId(id)) throw new AppError(400, "Invalid booking id");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const bookingResult = await client.query(
      `SELECT b.*, e.date FROM bookings b JOIN events e ON e.id = b.event_id
       WHERE b.id = $1 FOR UPDATE`,
      [Number(id)],
    );
    const booking = bookingResult.rows[0];
    if (!booking) throw new AppError(404, "Booking not found");
    if (Number(booking.attendee_id) !== attendeeId)
      throw new AppError(403, "You do not own this booking");
    if (booking.status === "cancelled")
      throw new AppError(409, "Booking is already cancelled");
    if (new Date(booking.date).getTime() <= Date.now()) {
      throw new AppError(
        400,
        "Cannot cancel a booking after the event has started",
      );
    }

    const updateResult = await client.query(
      `UPDATE bookings SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [Number(id)],
    );
    await client.query(
      "UPDATE events SET available_seats = available_seats + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
      [booking.tickets_booked, booking.event_id],
    );
    await client.query("COMMIT");
    return updateResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const bookingServices = {
  createBookingService,
  getBookingsService,
  cancelBookingService,
};
