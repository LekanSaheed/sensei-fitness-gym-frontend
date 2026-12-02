import { ResponseType } from "@/types";
import { ClosedReason, EventTicket, PublicEvent } from "@/types/Event";

/** Events happen at the gym, so times are always shown in gym time */
const TZ = "Africa/Lagos";

const format = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: TZ, ...options }).format(
    new Date(iso)
  );

export const eventDay = (iso: string) =>
  format(iso, { weekday: "short", day: "numeric", month: "short", year: "numeric" });

export const eventTime = (iso: string) =>
  format(iso, { hour: "numeric", minute: "2-digit", hour12: true });

export const eventMonth = (iso: string) => format(iso, { month: "short" });

export const eventDate = (iso: string) => format(iso, { day: "numeric" });

/** "Sat, 5 Dec 2026, 9:00 am to 11:00 am" */
export const eventWhen = (startsAt: string, endsAt: string) =>
  eventDay(startsAt) === eventDay(endsAt)
    ? `${eventDay(startsAt)}, ${eventTime(startsAt)} to ${eventTime(endsAt)}`
    : `${eventDay(startsAt)}, ${eventTime(startsAt)} to ${eventDay(endsAt)}, ${eventTime(endsAt)}`;

/** For <input type="datetime-local">; Lagos is always UTC+1 */
export const toLocalInput = (iso: string | null) =>
  iso
    ? new Date(new Date(iso).getTime() + 60 * 60 * 1000)
        .toISOString()
        .slice(0, 16)
    : "";

export const fromLocalInput = (value: string) =>
  new Date(`${value}:00+01:00`).toISOString();

export const CLOSED_LABELS: Record<ClosedReason, string> = {
  cancelled: "Cancelled",
  unavailable: "Not available",
  started: "Registration closed",
  deadline: "Registration closed",
  full: "Full",
};

/** Upcoming events for the website (server side) */
export const fetchEvents = async (
  limit?: number
): Promise<{ total: number; events: PublicEvent[] }> => {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_URL}/events${limit ? `?limit=${limit}` : ""}`,
      { next: { revalidate: 60, tags: ["events"] } }
    );

    const data: ResponseType<{ total: number; events: PublicEvent[] }> =
      await res.json();

    return { total: data?.data?.total || 0, events: data?.data?.events || [] };
  } catch {
    return { total: 0, events: [] };
  }
};

/** One event, always fresh so spots and price are right */
export const fetchEvent = async (slug: string): Promise<PublicEvent | null> => {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_BASE_URL}/events/${encodeURIComponent(slug)}`,
    { cache: "no-store" }
  );

  if (res.status === 404) return null;

  if (!res.ok) throw new Error("Couldn't load this event");

  const data: ResponseType<PublicEvent> = await res.json();

  return data?.data || null;
};

/** A ticket from its private link, or null when there's no such ticket */
export const fetchTicket = async (code: string): Promise<EventTicket | null> => {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_BASE_URL}/events/tickets/${encodeURIComponent(code)}`,
    { cache: "no-store" }
  );

  if (res.status === 404) return null;

  if (!res.ok) throw new Error("Couldn't load this ticket");

  const data: ResponseType<EventTicket> = await res.json();

  return data?.data || null;
};
