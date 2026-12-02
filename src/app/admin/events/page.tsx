"use client";

import Button from "@/components/button";
import SectionLoader from "@/components/SectionLoader";
import { ADMIN_EVENTS } from "@/constants/routes";
import { useGetAdminEventsQuery } from "@/redux/api-slices/events.slice";
import { eventWhen } from "@/utils/club-events";
import FormatNumber from "@/utils/format-number";
import { cldImage } from "@/utils/images";
import { CalendarAdd, Ticket } from "iconsax-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState } from "react";

const STATUS = {
  draft: "bg-gray-100 text-gray-600",
  published: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-rose-50 text-rose-700",
};

const EventsPage = () => {
  const [view, setView] = useState<"upcoming" | "past">("upcoming");

  const router = useRouter();

  const { data, isLoading, isFetching, isError, refetch } =
    useGetAdminEventsQuery({ view }, { refetchOnMountOrArgChange: true });

  const events = data?.data || [];

  const loading = isLoading || (isFetching && !events.length);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="inline-flex rounded-full bg-white border border-gray-200 p-1">
          {(["upcoming", "past"] as const).map((v) => (
            <button
              key={v}
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={`rounded-full px-4 py-1.5 text-[13px] font-semibold capitalize ${
                view === v ? "bg-default-black text-white" : "text-gray-600"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
        <Button
          label="New event"
          icon={CalendarAdd}
          fullRadius
          permissions={["manage_events"]}
          onClick={() => router.push(`${ADMIN_EVENTS}/new`)}
        />
      </div>

      <SectionLoader loading={loading} error={isError} refetch={refetch} />

      {!loading && !isError && events.length === 0 && (
        <div className="rounded-[18px] bg-white border border-gray-200/80 p-10 text-center">
          <Ticket size={32} color="var(--color-default)" variant="Bulk" className="mx-auto mb-2" />
          <p className="font-semibold">
            {view === "upcoming" ? "No upcoming events" : "No past events"}
          </p>
        </div>
      )}

      <ul className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {events.map((e) => (
          <li key={e._id}>
            <Link
              href={`${ADMIN_EVENTS}/${e._id}`}
              className="block h-full overflow-hidden rounded-[20px] bg-white border border-gray-200/80 hover:border-default/50 transition"
            >
              <div className="aspect-[16/8] bg-gray-100">
                {e.coverImage && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={cldImage(e.coverImage.url, { width: 640, height: 320 })}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold text-[16px] leading-tight">{e.title}</p>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${STATUS[e.status]}`}>
                    {e.status}
                  </span>
                </div>
                <p className="text-[12px] text-gray-500 mt-1">
                  {eventWhen(e.startsAt, e.endsAt)}
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-[13px]">
                  <span className="font-semibold">
                    {e.counts.confirmed}
                    {e.capacity ? ` / ${e.capacity}` : ""} going
                  </span>
                  <span className="text-gray-500">
                    {e.requiresFee ? FormatNumber.ngnAmount(e.fee) : "Free"}
                  </span>
                  {e.counts.refundsDue > 0 && (
                    <span className="font-semibold text-rose-600">
                      {e.counts.refundsDue} refund
                      {e.counts.refundsDue === 1 ? "" : "s"} needed
                    </span>
                  )}
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default EventsPage;
