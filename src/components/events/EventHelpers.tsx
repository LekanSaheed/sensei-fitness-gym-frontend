"use client";

import Alert from "@/components/alert";
import Button from "@/components/button";
import DialogModal from "@/components/dialog-modal";
import FormCard from "@/components/FormCard";
import Input from "@/components/input";
import SectionLoader from "@/components/SectionLoader";
import { DEFAULT_ERROR_MESSAGE } from "@/constants";
import {
  useAddHelperMutation,
  useGetHelpersQuery,
  useResetHelperMutation,
  useTurnOffHelperMutation,
} from "@/redux/api-slices/events.slice";
import { ErrorResponse } from "@/types";
import { AdminEvent, EventHelper, HelperAccess } from "@/types/Event";
import { isFetchBaseQueryError } from "@/utils";
import { eventDay, eventTime } from "@/utils/club-events";
import { Copy, Key, UserAdd } from "iconsax-react";
import React, { useState } from "react";
import toast from "react-hot-toast";

const STATUS: Record<EventHelper["status"], { label: string; className: string }> = {
  waiting: { label: "Not opened yet", className: "bg-amber-50 text-amber-700" },
  in_use: { label: "Ready", className: "bg-emerald-50 text-emerald-700" },
  locked: { label: "Locked: wrong PIN", className: "bg-rose-50 text-rose-700" },
  off: { label: "Off", className: "bg-gray-100 text-gray-600" },
};

const linkButton = "text-[13px] font-semibold px-2 py-1 rounded-full";

const copy = async (text: string, what: string) => {
  try {
    await navigator.clipboard.writeText(text);

    toast.success(`${what} copied`);
  } catch {
    toast.error("Couldn't copy. Select the text and copy it yourself.");
  }
};

const CopyRow = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-[14px] border border-gray-200 p-3">
    <p className="text-[12px] text-gray-500">{label}</p>
    <div className="flex items-center gap-3 mt-1">
      <p className="flex-1 min-w-0 font-mono text-[14px] break-all select-all">
        {value}
      </p>
      <button
        type="button"
        onClick={() => copy(value, label)}
        className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-2 text-[13px] font-semibold hover:bg-gray-200"
      >
        <Copy size={15} color="currentColor" />
        Copy
      </button>
    </div>
  </div>
);

/** People who can check attendees in at this event, without an account */
const EventHelpers = ({ event }: { event: AdminEvent }) => {
  const { data, isLoading, isError, refetch } = useGetHelpersQuery(event._id, {
    refetchOnMountOrArgChange: true,
  });

  const [add, addStatus] = useAddHelperMutation();

  const [reset, resetStatus] = useResetHelperMutation();

  const [turnOff, offStatus] = useTurnOffHelperMutation();

  const [name, setName] = useState("");

  const [email, setEmail] = useState("");

  const emailOk = !email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const [access, setAccess] = useState<HelperAccess | null>(null);

  const helpers = data?.data || [];

  /** Runs an action, showing any problem; returns what it gave back */
  const run = async <T,>(
    action: Promise<{ data?: { data?: T }; error?: unknown }>
  ): Promise<T | null> => {
    const res = await action;

    if (res.error) {
      toast.error(
        (isFetchBaseQueryError(res.error as never) &&
          ((res.error as { data?: ErrorResponse }).data as ErrorResponse)
            ?.error) ||
          DEFAULT_ERROR_MESSAGE
      );

      return null;
    }

    return res.data?.data ?? null;
  };

  return (
    <FormCard
      title="Check-in helpers"
      description="Give someone a private link to check people in at this event only. They don't need an account. Links work from 3 hours before the event until 3 hours after."
    >
      {event.status === "published" && (
        <form
          className="flex flex-col sm:flex-row sm:items-end gap-3 mb-5"
          onSubmit={async (e) => {
            e.preventDefault();

            const made = await run<HelperAccess>(
              add({
                id: event._id,
                name: name.trim(),
                email: email.trim(),
              }) as never
            );

            if (made) {
              setName("");
              setEmail("");
              setAccess(made);
            }
          }}
        >
          <div className="flex-1">
            <Input
              label="Helper's name"
              placeholder="e.g. Tunde, main gate"
              value={name}
              maxLength={80}
              remove_margin
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="flex-1">
            <Input
              label="Email link and PIN to (optional)"
              type="email"
              placeholder="name@example.com"
              autoComplete="off"
              value={email}
              maxLength={200}
              remove_margin
              error={emailOk ? undefined : "Check this email"}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <Button
            type="submit"
            label="Add helper"
            icon={UserAdd}
            fullRadius
            loading={addStatus.isLoading}
            disabled={
              name.trim().length < 2 || !emailOk || addStatus.isLoading
            }
          />
        </form>
      )}

      <SectionLoader loading={isLoading} error={isError} refetch={refetch} />

      {!isLoading && !isError && helpers.length === 0 && (
        <p className="text-[13px] text-gray-500">No helpers yet.</p>
      )}

      <ul className="divide-y">
        {helpers.map((h) => (
          <li
            key={h._id}
            className="flex flex-wrap items-center justify-between gap-3 py-3"
          >
            <div className="min-w-0">
              <p className="font-semibold break-words">{h.name}</p>
              <p className="text-[12px] text-gray-500">
                {h.email && `${h.email} · `}
                {h.checkIns} checked in
                {h.lastUsedAt &&
                  ` · last used ${eventDay(h.lastUsedAt)}, ${eventTime(h.lastUsedAt)}`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${STATUS[h.status].className}`}
              >
                {STATUS[h.status].label}
              </span>
              {event.status === "published" && (
                <Alert
                  title={`New link for ${h.name}?`}
                  description={`The old link and PIN stop working straight away. Use this if they changed phone, got locked out or lost the link.${
                    h.email ? ` The new ones will be emailed to ${h.email}.` : ""
                  }`}
                  continueLabel="Make new link"
                  loading={resetStatus.isLoading}
                  onContinueClick={async () => {
                    const made = await run<HelperAccess>(
                      reset({ id: event._id, helperId: h._id }) as never
                    );

                    if (made) setAccess(made);
                  }}
                  alertTrigger={
                    <button className={`${linkButton} hover:bg-gray-100`}>
                      New link
                    </button>
                  }
                />
              )}
              {h.status !== "off" && (
                <Alert
                  title={`Turn off ${h.name}?`}
                  description="Their link stops working straight away. People they've checked in stay checked in."
                  continueLabel="Turn off"
                  loading={offStatus.isLoading}
                  onContinueClick={async () => {
                    if (
                      await run(
                        turnOff({ id: event._id, helperId: h._id }) as never
                      )
                    ) {
                      toast.success(`${h.name} turned off`);
                    }
                  }}
                  alertTrigger={
                    <button
                      className={`${linkButton} text-rose-600 hover:bg-rose-50`}
                    >
                      Turn off
                    </button>
                  }
                />
              )}
            </div>
          </li>
        ))}
      </ul>

      <DialogModal
        open={!!access}
        setOpen={(open) => !open && setAccess(null)}
        title={`Link for ${access?.name || ""}`}
        description="Copy these now. They can't be shown again, but you can make a new link any time."
        icon={Key}
        size="md"
      >
        {access && (
          <div className="flex flex-col gap-3">
            {access.emailed !== null && (
              <p
                role="status"
                className={`rounded-[12px] px-4 py-3 text-[13px] font-semibold ${
                  access.emailed
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-rose-50 text-rose-700"
                }`}
              >
                {access.emailed
                  ? `Emailed to ${access.email}.`
                  : `We couldn't confirm the email to ${access.email} was sent. Copy the link and PIN and send them yourself.`}
              </p>
            )}
            <CopyRow
              label="Link"
              value={`${window.location.origin}/door#${access.token}`}
            />
            <CopyRow label="PIN" value={access.pin} />
            <p className="text-[13px] text-gray-600">
              {!access.emailed &&
                "Send the link and the PIN in separate messages. "}
              The link will only work on the first phone that enters the PIN.
            </p>
          </div>
        )}
      </DialogModal>
    </FormCard>
  );
};

export default EventHelpers;
