import type { Booking } from "@rezerwo/api-client";

/** The confirmed booking of the room with the earliest start that has not ended yet at `now` (an ongoing meeting counts). */
export function nextBooking(bookings: readonly Booking[], roomId: string, now: number): Booking | undefined {
  let next: Booking | undefined;
  for (const booking of bookings) {
    if (booking.roomId !== roomId || booking.status !== "confirmed" || Date.parse(booking.endsAt) <= now) continue;
    if (!next || Date.parse(booking.startsAt) < Date.parse(next.startsAt)) next = booking;
  }
  return next;
}
