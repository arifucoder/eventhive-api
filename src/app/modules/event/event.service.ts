import type { PoolClient } from "pg";
import { pool } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";
import { withTransaction } from "../../utils/transaction.js";
import type { EventRow, EventWithOrganizer } from "./event.interface.js";
import type { CreateEventPayload, UpdateEventPayload } from "./event.validation.js";

export const EVENT_COLUMNS = `id, title, description, category, date, location,
  total_seats, available_seats, price, organizer_id, created_at, updated_at`;

const createEvent = async (
  payload: CreateEventPayload,
  organizerId: number,
): Promise<EventRow> => {
  const { title, description, category, date, location, total_seats, price } = payload;

  // available_seats starts equal to total_seats
  const result = await pool.query<EventRow>(
    `INSERT INTO events
       (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING ${EVENT_COLUMNS}`,
    [title, description, category, date, location, total_seats, price, organizerId],
  );

  return result.rows[0]!;
};

const getAllEvents = async (search?: string): Promise<EventRow[]> => {
  if (search) {
    // escape LIKE wildcards so user input is matched literally
    const escaped = search.replace(/[\\%_]/g, "\\$&");
    const result = await pool.query<EventRow>(
      `SELECT ${EVENT_COLUMNS} FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC, id DESC`,
      [`%${escaped}%`],
    );
    return result.rows;
  }

  const result = await pool.query<EventRow>(
    `SELECT ${EVENT_COLUMNS} FROM events ORDER BY created_at DESC, id DESC`,
  );
  return result.rows;
};

type EventJoinRow = EventRow & {
  organizer_name: string;
  organizer_email: string;
};

const getEventById = async (id: number): Promise<EventWithOrganizer> => {
  const result = await pool.query<EventJoinRow>(
    `SELECT e.id, e.title, e.description, e.category, e.date, e.location,
            e.total_seats, e.available_seats, e.price, e.organizer_id,
            e.created_at, e.updated_at,
            u.name AS organizer_name, u.email AS organizer_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id],
  );

  const row = result.rows[0];
  if (!row) {
    throw new AppError(404, "Event not found");
  }

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.organizer_id,
      name: row.organizer_name,
      email: row.organizer_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
};

// Whitelist of columns that can be updated (column names never come from user input)
const UPDATABLE_FIELDS = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price",
] as const;

// Locks the event row, then checks: exists (404) -> owner (403)
const findOwnedEventForUpdate = async (
  client: PoolClient,
  eventId: number,
  userId: number,
): Promise<EventRow> => {
  const result = await client.query<EventRow>(
    `SELECT ${EVENT_COLUMNS} FROM events WHERE id = $1 FOR UPDATE`,
    [eventId],
  );
  const event = result.rows[0];

  if (!event) {
    throw new AppError(404, "Event not found");
  }
  if (event.organizer_id !== userId) {
    throw new AppError(403, "Forbidden: you can only modify your own events");
  }

  return event;
};

const getSoldTickets = async (client: PoolClient, eventId: number): Promise<number> => {
  const result = await client.query<{ sold: number }>(
    `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
     FROM bookings
     WHERE event_id = $1 AND status = 'confirmed'`,
    [eventId],
  );
  return result.rows[0]!.sold;
};

const updateEvent = async (
  eventId: number,
  userId: number,
  payload: UpdateEventPayload,
): Promise<EventRow> =>
  withTransaction(async (client) => {
    await findOwnedEventForUpdate(client, eventId, userId);

    const setClauses: string[] = [];
    const values: unknown[] = [];

    // build "column = $n" only for fields present in the body
    for (const field of UPDATABLE_FIELDS) {
      const value = payload[field];
      if (value !== undefined) {
        values.push(value);
        setClauses.push(`${field} = $${values.length}`);
      }
    }

    // seat adjustment: available = new total - confirmed tickets sold
    if (payload.total_seats !== undefined) {
      const sold = await getSoldTickets(client, eventId);
      const newAvailableSeats = payload.total_seats - sold;

      if (newAvailableSeats < 0) {
        throw new AppError(
          400,
          `Total seats cannot be lower than tickets already sold (${sold})`,
        );
      }

      values.push(newAvailableSeats);
      setClauses.push(`available_seats = $${values.length}`);
    }

    values.push(eventId);
    const result = await client.query<EventRow>(
      `UPDATE events
       SET ${setClauses.join(", ")}
       WHERE id = $${values.length}
       RETURNING ${EVENT_COLUMNS}`,
      values,
    );

    return result.rows[0]!;
  });

const deleteEvent = async (eventId: number, userId: number): Promise<void> =>
  withTransaction(async (client) => {
    await findOwnedEventForUpdate(client, eventId, userId);

    const confirmed = await client.query(
      `SELECT 1 FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'
       LIMIT 1`,
      [eventId],
    );
    if (confirmed.rowCount && confirmed.rowCount > 0) {
      throw new AppError(400, "Cannot delete event with confirmed bookings");
    }

    // cancelled bookings are removed by ON DELETE CASCADE
    await client.query("DELETE FROM events WHERE id = $1", [eventId]);
  });

export const eventService = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
