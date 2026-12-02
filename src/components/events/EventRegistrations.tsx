"use client";

import Button from "@/components/button";
import Table, { ColumnProps } from "@/components/table";
import { DEFAULT_ERROR_MESSAGE } from "@/constants";
import { usePaginationProps } from "@/hooks/usePaginate";
import {
  useGetEventRegistrationsQuery,
  useUpdateEventRegistrationMutation,
} from "@/redux/api-slices/events.slice";
import { ErrorResponse } from "@/types";
import { AdminEvent, RegistrationStatus } from "@/types/Event";
import { isFetchBaseQueryError } from "@/utils";
import { eventDay, eventTime } from "@/utils/club-events";
import FormatNumber from "@/utils/format-number";
import { DocumentDownload, ScanBarcode } from "iconsax-react";
import Cookies from "js-cookie";
import { useSearchParams } from "next/navigation";
import React, { useState } from "react";
import EventCheckIn from "./EventCheckIn";
import toast from "react-hot-toast";

const METHOD = {
  qr: "by QR code",
  code: "by ticket code",
  email: "by email",
  manual: "from this list",
};

const STATUS: Record<RegistrationStatus, { label: string; className: string }> =
  {
    confirmed: { label: "Confirmed", className: "bg-emerald-50 text-emerald-700" },
    pending: { label: "Paying now", className: "bg-amber-50 text-amber-700" },
    expired: { label: "Didn't pay", className: "bg-gray-100 text-gray-600" },
    cancelled: { label: "Cancelled", className: "bg-gray-100 text-gray-600" },
    needs_attention: { label: "Paid, no spot", className: "bg-rose-50 text-rose-700" },
  };

const small =
  "rounded-full border border-gray-300 px-3 py-1 text-[12px] font-semibold hover:border-default disabled:opacity-50";

/** Everyone who registered: attendance, refunds and a spreadsheet download */
const EventRegistrations = ({ event }: { event: AdminEvent }) => {
  const [checkingIn, setCheckingIn] = useState(false);

  const { page, limit } = usePaginationProps();

  const params = useSearchParams();

  const { data, isLoading, isFetching, isError, refetch } =
    useGetEventRegistrationsQuery({
      id: event._id,
      page,
      limit,
      search: params.get("searchQuery") || "",
      status: params.get("statusFilter") || "",
    });

  const [update] = useUpdateEventRegistrationMutation();

  const [busy, setBusy] = useState("");

  const [downloading, setDownloading] = useState(false);

  const change = async (
    registrationId: string,
    body: { attended: boolean } | { refunded: true }
  ) => {
    setBusy(registrationId);

    const res = await update({ id: event._id, registrationId, body });

    setBusy("");

    if ("error" in res && isFetchBaseQueryError(res.error)) {
      toast.error(
        (res.error.data as ErrorResponse)?.error || DEFAULT_ERROR_MESSAGE
      );
    } else {
      toast.success(res.data?.message || "Saved");
    }
  };

  const download = async () => {
    setDownloading(true);

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_BASE_URL}/admin/events/${event._id}/registrations/export`,
        { headers: { Authorization: `Bearer ${Cookies.get("access_token")}` } }
      );

      if (!res.ok) throw new Error();

      const url = URL.createObjectURL(await res.blob());

      const link = document.createElement("a");

      link.href = url;
      link.download = `${event.slug}-registrations.csv`;
      link.click();

      URL.revokeObjectURL(url);
    } catch {
      toast.error("Couldn't download the list. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  const columns: ColumnProps[] = [
    { label: "Name", field: "person" },
    { label: "Contact", field: "contact" },
    { label: "Status", field: "statusCell" },
    { label: "Price", field: "price" },
    { label: "Ticket", field: "ticket" },
    { label: "Registered", field: "when" },
    { label: "", field: "actions" },
  ];

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <h2 className="text-[16px] font-bold tracking-tight">Registrations</h2>
        {event.status === "published" && (
          <Button
            label="Check people in"
            icon={ScanBarcode}
            fullRadius
            onClick={() => setCheckingIn(true)}
          />
        )}
      </div>
      <EventCheckIn
        event={event}
        open={checkingIn}
        setOpen={setCheckingIn}
      />
      <Table
        columns={columns}
        loading={isLoading || isFetching}
        error={isError}
        refetch={refetch}
        totalRecords={data?.data?.paginationInfo?.totalItems || 0}
        filters={[
          {
            keyName: "statusFilter",
            title: "Status",
            options: [
              { label: "Everyone", value: "all" },
              { label: "Confirmed", value: "confirmed" },
              { label: "Attended", value: "attended" },
              { label: "Paying now", value: "pending" },
              { label: "Refund needed", value: "refunds" },
              { label: "Didn't pay", value: "expired" },
              { label: "Cancelled", value: "cancelled" },
            ],
            classNames: { trigger: "w-[150px]" },
          },
        ]}
        customNode={
          <Button
            label="Download list"
            icon={DocumentDownload}
            variant="outlined"
            color="black"
            size="sm"
            loading={downloading}
            disabled={downloading}
            onClick={download}
          />
        }
        rows={(data?.data?.data || []).map((r, id) => ({
          ...r,
          id,
          person: (
            <div>
              <p className="font-semibold text-gray-900">{r.name}</p>
              <p className="text-[11px] text-gray-500">
                {r.user ? "Member" : "Guest"}
                {r.registeredByName && ` · registered by ${r.registeredByName}`}
              </p>
            </div>
          ),
          contact: (
            <div className="text-[12px]">
              <p>{r.email}</p>
              <p className="text-gray-500">{r.phone}</p>
            </div>
          ),
          statusCell: (
            <div>
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${STATUS[r.status].className}`}
              >
                {r.attendedAt ? "Attended" : STATUS[r.status].label}
              </span>
              {r.attendedAt && r.attendedMethod && (
                <p className="text-[11px] text-gray-500 mt-1.5">
                  {METHOD[r.attendedMethod]}
                  {r.attendedByName && ` · ${r.attendedByName}`}
                </p>
              )}
              {r.refundStatus !== "none" && (
                <p
                  className={`text-[11px] mt-1.5 ${
                    r.refundStatus === "due" ? "text-rose-600 font-semibold" : "text-gray-500"
                  }`}
                >
                  {r.refundStatus === "due" ? "Refund" : "Refunded"}{" "}
                  {FormatNumber.ngnAmount(r.refundAmount)} · {r.refundNote}
                </p>
              )}
            </div>
          ),
          price: r.amount > 0 ? FormatNumber.ngnAmount(r.amount) : "Free",
          ticket: (
            <span className="font-mono text-[12px]">{r.ticketCode}</span>
          ),
          when: `${eventDay(r.createdAt)}, ${eventTime(r.createdAt)}`,
          actions: (
            <div className="flex gap-2">
              {r.status === "confirmed" && (
                <button
                  className={small}
                  disabled={busy === r._id}
                  onClick={() => change(r._id, { attended: !r.attendedAt })}
                >
                  {r.attendedAt ? "Undo attended" : "Mark attended"}
                </button>
              )}
              {r.refundStatus === "due" && (
                <button
                  className={small}
                  disabled={busy === r._id}
                  onClick={() => change(r._id, { refunded: true })}
                >
                  Mark refunded
                </button>
              )}
            </div>
          ),
        }))}
      />
    </section>
  );
};

export default EventRegistrations;
