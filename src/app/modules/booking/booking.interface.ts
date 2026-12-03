export type BookingStatus = "confirmed" | "cancelled";

export type BookingRow = {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string; // NUMERIC -> string, e.g. "3000.00"
  status: BookingStatus;
  created_at: Date;
  updated_at: Date;
};
