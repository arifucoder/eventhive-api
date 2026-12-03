import { AppError } from "../../utils/AppError.js";
import { withTransaction } from "../../utils/transaction.js";
import type { BookingRow } from "./booking.interface.js";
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
       VALUES ($1, $2, $3, $4::numeric * $3, 'confirmed')
       RETURNING ${BOOKING_COLUMNS}`,
      [event_id, userId, tickets_booked, event.price],
    );

    return bookingResult.rows[0]!;
  });

export const bookingService = {
  createBooking,
};
