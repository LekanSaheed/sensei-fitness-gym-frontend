import TicketQr from "@/components/events/TicketQr";
import { PUBLIC_EVENTS } from "@/constants/routes";
import { eventWhen, fetchTicket } from "@/utils/club-events";
import { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import React from "react";

// Tickets are private: keep them out of search engines and link previews
export const metadata: Metadata = {
  title: "Your ticket | SEN-SEI Fitness",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const TicketPage = async ({ params }: { params: Promise<{ code: string }> }) => {
  const ticket = await fetchTicket((await params).code);

  if (!ticket) notFound();

  return (
    <section className="px-4 py-12 md:py-20">
      <div className="mx-auto max-w-[420px] rounded-[28px] border border-white/10 bg-white/[0.05] p-6 text-center">
        <p className="text-[13px] text-default">Ticket for {ticket.name}</p>
        <h1 className="font-league uppercase text-[42px] leading-none mt-1 mb-6 break-words">
          {ticket.event.title}
        </h1>

        {ticket.cancelled ? (
          <p className="rounded-[14px] bg-rose-500/15 border border-rose-400/40 px-4 py-3 font-semibold text-rose-200">
            This event has been cancelled.
          </p>
        ) : (
          <>
            <TicketQr code={ticket.ticketCode} size={220} />
            <p className="mt-4 text-[14px] text-white/70">
              {ticket.attended
                ? "Already checked in"
                : "Show this when you arrive"}
            </p>
          </>
        )}

        <p className="mt-6 text-[15px]">
          {eventWhen(ticket.event.startsAt, ticket.event.endsAt)}
        </p>
        <p className="text-[14px] text-white/60">{ticket.event.location}</p>

        <Link
          href={`${PUBLIC_EVENTS}/${ticket.event.slug}`}
          className="mt-6 inline-block text-[14px] font-semibold text-default"
        >
          View event
        </Link>
      </div>
    </section>
  );
};

export default TicketPage;
