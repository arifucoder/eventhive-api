import { pool } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";
import { withTransaction } from "../../utils/transaction.js";
import type { BookingRow, BookingStatus, UserBooking } from "./booking.interface.js";
import type { CreateBookingPayload } from "./booking.validation.js";

export const BOOKING_COLUMNS = `id, event_id, attendee_id, tickets_booked, total_price,
  status, created_at, updated_at`;

type EventForBooking = {
  id: number;
  organizer_id: number;
  date: Date;
  available_seats: number;
  price: string;
};

const createBooking = async (
  userId: number,
  payload: CreateBookingPayload,
): Promise<BookingRow> =>
  withTransaction(async (client) => {
    const { event_id, tickets_booked } = payload;

    // 1. find event + lock the row so two bookings can't oversell seats
    const eventResult = await client.query<EventForBooking>(
      `SELECT id, organizer_id, date, available_seats, price
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [event_id],
    );
    const event = eventResult.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }

    // 2. organizer cannot book own event
    if (event.organizer_id === userId) {
      throw new AppError(403, "Organizers cannot book tickets for their own events");
    }

    // 3. event already passed
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, "Cannot book tickets for an event that has already passed");
    }

    // 4. enough seats?
    if (event.available_seats < tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    // 6. decrement seats
    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1
       WHERE id = $2`,
      [tickets_booked, event_id],
    );

    // 5 + 6. total_price = price * tickets (calculated in SQL as NUMERIC, no float errors)
    const bookingResult = await client.query<BookingRow>(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4::numeric * $5::integer, 'confirmed')
       RETURNING ${BOOKING_COLUMNS}`,
      [event_id, userId, tickets_booked, event.price, tickets_booked],
    );

    return bookingResult.rows[0]!;
  });

type UserBookingJoinRow = {
  id: number;
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
  event_id: number;
  event_title: string;
  event_date: Date;
  event_location: string;
};

const getUserBookings = async (userId: number): Promise<UserBooking[]> => {
  const result = await pool.query<UserBookingJoinRow>(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
            e.id AS event_id, e.title AS event_title,
            e.date AS event_date, e.location AS event_location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [userId],
  );

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

const cancelBooking = async (bookingId: number, userId: number): Promise<BookingRow> =>
  withTransaction(async (client) => {
    // 1. booking exists (404) -> belongs to caller (403)
    const bookingResult = await client.query<BookingRow>(
      `SELECT ${BOOKING_COLUMNS} FROM bookings WHERE id = $1 FOR UPDATE`,
      [bookingId],
    );
    const booking = bookingResult.rows[0];

    if (!booking) {
      throw new AppError(404, "Booking not found");
    }
    if (booking.attendee_id !== userId) {
      throw new AppError(403, "Forbidden: you can only cancel your own bookings");
    }

    // 2. already cancelled -> 409
    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }

    // 3. event already started -> 400 (lock event row before changing seats)
    const eventResult = await client.query<{ date: Date }>(
      "SELECT date FROM events WHERE id = $1 FOR UPDATE",
      [booking.event_id],
    );
    const event = eventResult.rows[0]!;

    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, "Cannot cancel a booking after the event has started");
    }

    // 4. give seats back + mark cancelled
    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id],
    );

    const updated = await client.query<BookingRow>(
      `UPDATE bookings
       SET status = 'cancelled'
       WHERE id = $1
       RETURNING ${BOOKING_COLUMNS}`,
      [bookingId],
    );

    return updated.rows[0]!;
  });

export const bookingService = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
