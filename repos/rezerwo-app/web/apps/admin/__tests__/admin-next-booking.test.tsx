import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Booking, Room } from "@rezerwo/api-client";

const api = vi.hoisted(() => ({ getRooms: vi.fn(), getBookings: vi.fn() }));
vi.mock("@rezerwo/api-client", async (importOriginal) => ({ ...(await importOriginal<typeof import("@rezerwo/api-client")>()), ...api }));

import AdminPage from "../components/AdminPage";

function room(id: string, name: string, office: string): Room {
  return { id, name, office, capacity: 4, equipment: null, hourlyRateMinor: 4000, weeklyBookingCount: 0 };
}
function booking(id: string, roomId: string, startsAt: string, endsAt: string, status: Booking["status"] = "confirmed"): Booking {
  return { id, roomId, roomName: "", office: "", startsAt, endsAt, title: id, attendees: 2, status };
}

const rooms = [room("1", "Wisła", "Warszawa"), room("2", "Odra", "Warszawa"), room("5", "Pilica", "Warszawa"), room("7", "Tejo", "Lizbona"), room("8", "Douro", "Lizbona")];
const bookings = [
  booking("wisla-2", "1", "2026-12-19T11:00:00Z", "2026-12-19T12:00:00Z"),
  booking("wisla-1-cancelled", "1", "2026-12-18T09:00:00Z", "2026-12-18T10:00:00Z", "cancelled"),
  booking("odra-1", "2", "2026-12-18T11:00:00Z", "2026-12-18T12:00:00Z"),
  booking("odra-past", "2", "2026-12-16T11:00:00Z", "2026-12-16T12:00:00Z"),
  booking("pilica-1", "5", "2026-12-19T09:00:00Z", "2026-12-19T10:00:00Z"),
  booking("tejo-1", "7", "2026-12-18T10:00:00Z", "2026-12-18T11:00:00Z"),
];

function roomsTable() {
  return within(screen.getByRole("heading", { name: "Sale biura" }).closest("section") as HTMLElement).getByRole("table");
}
async function nextBookingCell(name: string) {
  const row = (await within(roomsTable()).findByText(name)).closest("tr") as HTMLElement;
  const cells = within(row).getAllByRole("cell");
  return cells[cells.length - 1];
}

describe("next booking column", () => {
  const originalTz = process.env.TZ;
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-17T12:00:00Z"));
    api.getRooms.mockResolvedValue(rooms);
    api.getBookings.mockResolvedValue(bookings);
  });
  afterEach(() => { vi.useRealTimers(); process.env.TZ = originalTz; });

  it("adds the column last and keeps the other columns", async () => {
    render(<AdminPage />);
    await within(roomsTable()).findByText("Wisła");
    expect(within(roomsTable()).getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual(["Sala", "Pojemność", "Stawka", "Wyposażenie", "Najbliższa rezerwacja"]);
    const bookingsTable = within(screen.getByRole("heading", { name: "Rezerwacje biura" }).closest("section") as HTMLElement).getByRole("table");
    expect(within(bookingsTable).getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual(["Spotkanie", "Sala", "Termin", "Status"]);
  });

  it("shows the next confirmed booking in office time or brak", async () => {
    process.env.TZ = "Etc/UTC";
    render(<AdminPage />);
    expect(await nextBookingCell("Wisła")).toHaveTextContent(/^19 gru, 12:00–13:00$/);
    expect(await nextBookingCell("Odra")).toHaveTextContent(/^18 gru, 12:00–13:00$/);
    expect(await nextBookingCell("Pilica")).toHaveTextContent(/^19 gru, 10:00–11:00$/);
  });

  it("uses the Lisbon office time zone regardless of the browser zone", async () => {
    process.env.TZ = "Europe/Warsaw";
    render(<AdminPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Lizbona" }));
    expect(await nextBookingCell("Tejo")).toHaveTextContent(/^18 gru, 10:00–11:00$/);
    expect(await nextBookingCell("Douro")).toHaveTextContent(/^brak$/);
  });

  it("keeps the value from the moment the panel was opened", async () => {
    render(<AdminPage />);
    expect(await nextBookingCell("Odra")).toHaveTextContent("18 gru, 12:00–13:00");
    vi.setSystemTime(new Date("2026-12-18T13:00:00Z"));
    fireEvent.click(screen.getByRole("button", { name: "Lizbona" }));
    fireEvent.click(screen.getByRole("button", { name: "Warszawa" }));
    expect(await nextBookingCell("Odra")).toHaveTextContent("18 gru, 12:00–13:00");
  });
});
