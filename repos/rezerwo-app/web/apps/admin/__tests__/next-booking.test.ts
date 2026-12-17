import { afterEach, describe, expect, it } from "vitest";
import type { Booking } from "@rezerwo/api-client";
import { formatBookingTime, formatOfficeBookingSlot } from "@rezerwo/date-utils";
import { nextBooking } from "../components/next-booking";

function booking(id: string, startsAt: string, endsAt: string, overrides: Partial<Booking> = {}): Booking {
  return { id, roomId: "1", roomName: "Wisła", office: "Warszawa", startsAt, endsAt, title: id, attendees: 2, status: "confirmed", ...overrides };
}

const now = Date.parse("2026-12-17T12:00:00Z");

describe("nextBooking", () => {
  it("picks the earliest upcoming confirmed booking regardless of input order", () => {
    const bookings = [
      booking("later", "2026-12-19T09:00:00Z", "2026-12-19T10:00:00Z"),
      booking("earliest", "2026-12-18T09:00:00Z", "2026-12-18T10:00:00Z"),
      booking("middle", "2026-12-18T11:00:00Z", "2026-12-18T12:00:00Z"),
    ];
    expect(nextBooking(bookings, "1", now)?.id).toBe("earliest");
  });

  it("keeps an ongoing meeting as the next booking", () => {
    const bookings = [
      booking("upcoming", "2026-12-17T13:00:00Z", "2026-12-17T14:00:00Z"),
      booking("ongoing", "2026-12-17T11:30:00Z", "2026-12-17T12:30:00Z"),
    ];
    expect(nextBooking(bookings, "1", now)?.id).toBe("ongoing");
  });

  it("skips a meeting that ends exactly now or earlier", () => {
    const bookings = [
      booking("past", "2026-12-16T09:00:00Z", "2026-12-16T10:00:00Z"),
      booking("ends-now", "2026-12-17T11:00:00Z", "2026-12-17T12:00:00Z"),
      booking("upcoming", "2026-12-18T09:00:00Z", "2026-12-18T10:00:00Z"),
    ];
    expect(nextBooking(bookings, "1", now)?.id).toBe("upcoming");
  });

  it("ignores cancelled bookings even when they start first", () => {
    const bookings = [
      booking("cancelled", "2026-12-18T09:00:00Z", "2026-12-18T10:00:00Z", { status: "cancelled" }),
      booking("confirmed", "2026-12-19T11:00:00Z", "2026-12-19T12:00:00Z"),
    ];
    expect(nextBooking(bookings, "1", now)?.id).toBe("confirmed");
  });

  it("matches bookings by room id, not by room name", () => {
    const bookings = [
      booking("other-room", "2026-12-18T09:00:00Z", "2026-12-18T10:00:00Z", { roomId: "2" }),
      booking("own-room", "2026-12-19T09:00:00Z", "2026-12-19T10:00:00Z", { roomId: "1", roomName: "Inna nazwa" }),
    ];
    expect(nextBooking(bookings, "1", now)?.id).toBe("own-room");
    expect(nextBooking(bookings, "3", now)).toBeUndefined();
  });

  it("returns nothing when only past or cancelled bookings exist", () => {
    const bookings = [
      booking("past", "2026-12-16T09:00:00Z", "2026-12-16T10:00:00Z"),
      booking("cancelled", "2026-12-18T09:00:00Z", "2026-12-18T10:00:00Z", { status: "cancelled" }),
    ];
    expect(nextBooking(bookings, "1", now)).toBeUndefined();
    expect(nextBooking([], "1", now)).toBeUndefined();
  });
});

describe("formatOfficeBookingSlot", () => {
  const originalTz = process.env.TZ;
  afterEach(() => { process.env.TZ = originalTz; });

  it("formats day and hours as in the ticket example", () => {
    expect(formatOfficeBookingSlot("2026-12-18T09:00:00Z", "2026-12-18T10:00:00Z", "Europe/Warsaw")).toBe("18 gru, 10:00–11:00");
  });

  it.each(["Etc/UTC", "Europe/Warsaw", "Europe/Lisbon", "America/New_York"])("uses the office time zone when the process runs in %s", (tz) => {
    process.env.TZ = tz;
    expect(formatOfficeBookingSlot("2026-12-18T10:00:00Z", "2026-12-18T11:00:00Z", "Europe/Lisbon")).toBe("18 gru, 10:00–11:00");
    expect(formatOfficeBookingSlot("2026-12-18T09:00:00Z", "2026-12-18T10:00:00Z", "Europe/Warsaw")).toBe("18 gru, 10:00–11:00");
  });

  it("really switches the process time zone in these tests", () => {
    process.env.TZ = "Europe/Warsaw";
    expect(formatBookingTime("2026-12-18T10:00:00Z")).toBe("11:00");
    process.env.TZ = "Etc/UTC";
    expect(formatBookingTime("2026-12-18T10:00:00Z")).toBe("10:00");
  });

  it("uses the office calendar day when it differs from the UTC day", () => {
    process.env.TZ = "Etc/UTC";
    expect(formatOfficeBookingSlot("2026-12-18T23:30:00Z", "2026-12-19T00:30:00Z", "Europe/Warsaw")).toBe("19 gru, 00:30–01:30");
  });

  it("follows daylight saving time in the office zone", () => {
    expect(formatOfficeBookingSlot("2026-07-01T09:00:00Z", "2026-07-01T10:00:00Z", "Europe/Lisbon")).toBe("1 lip, 10:00–11:00");
    expect(formatOfficeBookingSlot("2026-07-01T09:00:00Z", "2026-07-01T10:00:00Z", "Europe/Warsaw")).toBe("1 lip, 11:00–12:00");
  });
});
