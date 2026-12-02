import { PUBLIC_EVENTS } from "@/constants/routes";
import { PublicEvent } from "@/types/Event";
import Link from "next/link";
import React from "react";
import EventCard from "./event-card";
import SectionHeader from "./section-header";

/** Landing page: the next few events, with a link to all of them */
const EventsGlimpse = ({
  events,
  total,
}: {
  events: PublicEvent[];
  total: number;
}) => {
  if (!events.length) return null;

  return (
    <section
      id="events"
      className="relative overflow-hidden bg-default-black border-b border-white/10 py-20 md:py-28 px-4"
    >
      <div className="pointer-events-none absolute right-0 top-0 size-[420px] rounded-full bg-default/10 blur-[120px]" />
      <div className="container mx-auto max-w-7xl relative">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-12">
          <SectionHeader
            align="left"
            eyebrow="What's on"
            title={
              <>
                Upcoming <span className="text-default">Events</span>
              </>
            }
            description="Join us at the gym. Members and guests are welcome."
            className="!mb-0 max-w-[560px]"
          />
          <Link
            href={PUBLIC_EVENTS}
            className="shrink-0 self-start md:self-auto inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3 text-[13px] font-semibold uppercase tracking-[0.15em] hover:bg-default hover:border-default transition"
          >
            See more{total > events.length ? ` (${total})` : ""}
            <span aria-hidden>→</span>
          </Link>
        </div>

        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((event) => (
            <li key={event._id}>
              <EventCard event={event} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default EventsGlimpse;
