import { PUBLIC_EVENTS } from "@/constants/routes";
import { PublicEvent } from "@/types/Event";
import {
  CLOSED_LABELS,
  eventDate,
  eventMonth,
  eventTime,
} from "@/utils/club-events";
import FormatNumber from "@/utils/format-number";
import { cldImage } from "@/utils/images";
import Link from "next/link";
import React from "react";

/** An upcoming event on the website */
const EventCard = ({ event }: { event: PublicEvent }) => (
  <Link
    href={`${PUBLIC_EVENTS}/${event.slug}`}
    className="group flex h-full flex-col overflow-hidden rounded-[24px] border border-white/10 bg-white/[0.04] transition hover:border-default/60 focus-visible:ring-4 focus-visible:ring-default/40 outline-none"
  >
    <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-default/40 to-black">
      {event.coverImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={cldImage(event.coverImage.url, { width: 800, height: 500 })}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
      )}
      <div className="absolute top-3 left-3 rounded-[14px] bg-white px-3 py-2 text-center text-black">
        <p className="text-[10px] font-bold uppercase tracking-widest text-default">
          {eventMonth(event.startsAt)}
        </p>
        <p className="font-league text-[28px] leading-none">
          {eventDate(event.startsAt)}
        </p>
      </div>
      <span className="absolute top-3 right-3 rounded-full bg-black/70 px-3 py-1 text-[12px] font-semibold">
        {event.requiresFee ? FormatNumber.ngnAmount(event.fee) : "Free"}
      </span>
    </div>
    <div className="flex flex-1 flex-col p-5">
      <h3 className="font-league uppercase text-[30px] leading-none group-hover:text-default transition-colors">
        {event.title}
      </h3>
      <p className="mt-2 text-[13px] text-white/60">
        {eventTime(event.startsAt)} · {event.location}
      </p>
      <p className="mt-auto pt-4 text-[13px] font-semibold text-default">
        {event.closedReason
          ? CLOSED_LABELS[event.closedReason]
          : event.spotsLeft !== null && event.spotsLeft <= 10
          ? `Only ${event.spotsLeft} spot${event.spotsLeft === 1 ? "" : "s"} left`
          : "Register"}{" "}
        <span aria-hidden>→</span>
      </p>
    </div>
  </Link>
);

export default EventCard;
