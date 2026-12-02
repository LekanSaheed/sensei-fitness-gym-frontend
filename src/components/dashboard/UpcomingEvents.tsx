"use client";

import { PUBLIC_EVENTS } from "@/constants/routes";
import {
  useGetMyRegistrationsQuery,
  useGetUpcomingEventsQuery,
} from "@/redux/api-slices/events.slice";
import {
  CLOSED_LABELS,
  eventDate,
  eventMonth,
  eventTime,
} from "@/utils/club-events";
import FormatNumber from "@/utils/format-number";
import Link from "next/link";
import React from "react";
import SectionTitle from "./SectionTitle";

/** Member dashboard: the next three events. Hidden when there are none. */
const UpcomingEvents = () => {
  const { data } = useGetUpcomingEventsQuery(
    { limit: 3 },
    { refetchOnMountOrArgChange: 60 }
  );

  const mine = useGetMyRegistrationsQuery(null, {
    refetchOnMountOrArgChange: 60,
  });

  const events = data?.data?.events || [];

  if (!events.length) return null;

  const statusOf = (id: string) =>
    mine.data?.data?.find((r) => r.event === id && !r.forOther)?.status;

  return (
    <section>
      <SectionTitle
        action={
          <Link
            href={PUBLIC_EVENTS}
            className="text-[13px] font-semibold text-default"
          >
            See all
          </Link>
        }
      >
        Upcoming events
      </SectionTitle>
      <ul className="flex flex-col gap-2.5">
        {events.map((e) => {
          const status = statusOf(e._id);

          return (
            <li key={e._id}>
              <Link
                href={`${PUBLIC_EVENTS}/${e.slug}`}
                className="flex items-center gap-4 rounded-[22px] bg-white dark:bg-card border border-gray-200/70 dark:border-border p-3 transition active:scale-[0.99]"
              >
                <div className="shrink-0 rounded-[16px] bg-default-black dark:bg-secondary text-white px-3.5 py-2.5 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-default-tertiary">
                    {eventMonth(e.startsAt)}
                  </p>
                  <p className="font-league text-[28px] leading-none">
                    {eventDate(e.startsAt)}
                  </p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold truncate">{e.title}</p>
                  <p className="text-[12px] text-gray-500 dark:text-muted-foreground truncate">
                    {eventTime(e.startsAt)} · {e.location}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[12px] font-semibold ${
                    status === "confirmed"
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      : status === "pending"
                      ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      : e.closedReason
                      ? "bg-gray-500/10 text-gray-500"
                      : "bg-default text-white"
                  }`}
                >
                  {status === "confirmed"
                    ? "You're going"
                    : status === "pending"
                    ? "Finish paying"
                    : e.closedReason
                    ? CLOSED_LABELS[e.closedReason]
                    : e.requiresFee
                    ? FormatNumber.ngnAmount(e.fee)
                    : "Free"}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default UpcomingEvents;
