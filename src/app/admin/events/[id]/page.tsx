"use client";

import Alert from "@/components/alert";
import EventHelpers from "@/components/events/EventHelpers";
import EventForm from "@/components/events/EventForm";
import EventRegistrations from "@/components/events/EventRegistrations";
import SectionLoader from "@/components/SectionLoader";
import { DEFAULT_ERROR_MESSAGE } from "@/constants";
import { ADMIN_EVENTS, PUBLIC_EVENTS } from "@/constants/routes";
import {
  useCancelEventMutation,
  useDeleteEventMutation,
  useGetAdminEventQuery,
  useUpdateEventMutation,
} from "@/redux/api-slices/events.slice";
import { ErrorResponse } from "@/types";
import { isFetchBaseQueryError } from "@/utils";
import { eventWhen } from "@/utils/club-events";
import FormatNumber from "@/utils/format-number";
import { Export } from "iconsax-react";
import { useParams, useRouter } from "next/navigation";
import React from "react";
import toast from "react-hot-toast";

type Result = {
  data?: { success?: boolean; message?: string };
  error?: unknown;
};

/** Shows the outcome; returns whether it worked */
const report = (res: Result) => {
  if (res.error || !res.data?.success) {
    const data =
      res.error && isFetchBaseQueryError(res.error as never)
        ? ((res.error as { data?: ErrorResponse }).data as ErrorResponse)
        : undefined;

    toast.error(data?.error || DEFAULT_ERROR_MESSAGE);

    return false;
  }

  toast.success(res.data.message || "Saved");

  fetch("/admin/api/revalidate?tag=events").catch(() => null);

  return true;
};

const EventPage = () => {
  const { id } = useParams() as { id: string };

  const router = useRouter();

  const { data, isLoading, isError, refetch } = useGetAdminEventQuery(id, {
    refetchOnMountOrArgChange: true,
  });

  const [update, updateStatus] = useUpdateEventMutation();

  const [cancel, cancelStatus] = useCancelEventMutation();

  const [remove, removeStatus] = useDeleteEventMutation();

  const event = data?.data;

  if (!event) {
    return <SectionLoader loading={isLoading} error={isError} refetch={refetch} />;
  }

  const stats = [
    {
      label: "Going",
      value: `${event.counts.confirmed}${event.capacity ? ` / ${event.capacity}` : ""}`,
    },
    { label: "Paying now", value: event.counts.pending, hide: !event.requiresFee && !event.counts.pending },
    { label: "Attended", value: event.counts.attended },
    {
      label: "Paid by people going",
      value: FormatNumber.ngnAmount(event.counts.collected),
      hide: !event.requiresFee && !event.counts.collected,
    },
    { label: "Refunds needed", value: event.counts.refundsDue, hide: !event.counts.refundsDue },
  ].filter((s) => !s.hide);

  const pill =
    "inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-semibold";

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-[22px] bg-default-black text-white p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[12px] uppercase tracking-[0.2em] text-default-tertiary">
              {event.status}
            </p>
            <h2 className="text-[24px] md:text-[28px] font-bold leading-tight">
              {event.title}
            </h2>
            <p className="text-[13px] text-white/70 mt-1">
              {eventWhen(event.startsAt, event.endsAt)} · {event.location}
            </p>
          </div>
          <div className="flex flex-wrap gap-1">
            {event.status !== "draft" && (
              <a
                href={`${PUBLIC_EVENTS}/${event.slug}`}
                target="_blank"
                rel="noreferrer"
                className={`${pill} hover:bg-white/10`}
              >
                <Export size={16} color="currentColor" />
                View on website
              </a>
            )}
            {event.status === "published" && (
              <Alert
                title="Cancel this event?"
                description={`Everyone registered will be emailed, and registration closes for good.${
                  event.counts.collected > 0
                    ? " You'll need to refund people who paid, in Paystack."
                    : ""
                } This can't be undone.`}
                continueLabel="Cancel event"
                loading={cancelStatus.isLoading}
                onContinueClick={async () => report((await cancel(id)) as Result)}
                alertTrigger={
                  <button className={`${pill} text-rose-300 hover:bg-white/10`}>
                    Cancel event
                  </button>
                }
              />
            )}
            {!event.hasRegistrations && (
              <Alert
                title="Delete this event?"
                description="Nobody has registered, so it will be removed completely. This can't be undone."
                continueLabel="Delete"
                loading={removeStatus.isLoading}
                onContinueClick={async () => {
                  if (report((await remove(id)) as Result)) {
                    router.replace(ADMIN_EVENTS);
                  }
                }}
                alertTrigger={
                  <button className={`${pill} text-rose-300 hover:bg-white/10`}>
                    Delete
                  </button>
                }
              />
            )}
          </div>
        </div>
        <dl className="flex flex-wrap gap-x-10 gap-y-3 mt-5">
          {stats.map((s) => (
            <div key={s.label}>
              <dd className="text-[24px] font-black tabular-nums">{s.value}</dd>
              <dt className="text-[12px] text-white/60">{s.label}</dt>
            </div>
          ))}
        </dl>
      </section>

      <EventRegistrations event={event} />

      {event.status !== "draft" && <EventHelpers event={event} />}

      {event.status !== "cancelled" && (
        <EventForm
          key={event._id}
          event={event}
          loading={updateStatus.isLoading}
          onSubmit={async (body) => {
            report((await update({ id, body })) as Result);
          }}
        />
      )}
    </div>
  );
};

export default EventPage;
