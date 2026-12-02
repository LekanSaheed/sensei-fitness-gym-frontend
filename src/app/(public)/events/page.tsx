import EventCard from "@/components/landing-page/event-card";
import SectionHeader from "@/components/landing-page/section-header";
import { fetchEvents } from "@/utils/club-events";
import { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Events | SEN-SEI Fitness",
  description: "Upcoming events at SEN-SEI Fitness.",
};

const EventsPage = async () => {
  const { events } = await fetchEvents();

  return (
    <section className="relative overflow-hidden px-4 pt-10 pb-24 md:pt-16">
      <div className="container mx-auto max-w-7xl">
        <SectionHeader
          eyebrow="What's on"
          title={
            <>
              Upcoming <span className="text-default">Events</span>
            </>
          }
          description="Pick an event to see the details and save your spot."
        />

        {events.length === 0 ? (
          <p className="text-center text-white/50 py-16">
            No upcoming events right now. Check back soon.
          </p>
        ) : (
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event) => (
              <li key={event._id}>
                <EventCard event={event} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};

export default EventsPage;
