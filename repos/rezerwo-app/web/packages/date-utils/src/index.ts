export function todayIso(): string { return new Date().toISOString().slice(0, 10); }
export function formatDate(date: string): string { return new Intl.DateTimeFormat("pl-PL", { dateStyle: "long" }).format(new Date(`${date}T12:00:00`)); }

export function formatBookingTime(value: string): string {
  return new Intl.DateTimeFormat("pl-PL", { hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

export function formatBookingRange(startsAt: string, endsAt: string): string {
  return `${formatBookingTime(startsAt)}–${formatBookingTime(endsAt)}`;
}

export function toOfficeDate(value: string | Date, officeTimeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: officeTimeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value));
}

/** Formats a booking slot as "18 gru, 10:00–11:00" in the given office time zone, independent of the browser's zone. */
export function formatOfficeBookingSlot(startsAt: string, endsAt: string, officeTimeZone?: string): string {
  const day = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "short", timeZone: officeTimeZone }).format(new Date(startsAt));
  const time = new Intl.DateTimeFormat("pl-PL", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: officeTimeZone });
  return `${day}, ${time.format(new Date(startsAt))}–${time.format(new Date(endsAt))}`;
}
