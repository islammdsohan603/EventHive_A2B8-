// Create Booking Request
export interface BookingCreateInput {
  event_id: number;
  tickets_booked: number;
}

// Booking Database Record
export interface BookingRecord {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: "confirmed" | "cancelled";
  created_at: Date;
  updated_at: Date;
}
