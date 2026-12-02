"use client";

import DialogModal from "@/components/dialog-modal";
import { DEFAULT_ERROR_MESSAGE } from "@/constants";
import {
  useFindTicketsMutation,
  useUpdateEventRegistrationMutation,
} from "@/redux/api-slices/events.slice";
import { ErrorResponse } from "@/types";
import { AdminEvent } from "@/types/Event";
import { isFetchBaseQueryError } from "@/utils";
import { ScanBarcode } from "iconsax-react";
import React from "react";
import CheckInPanel from "./CheckInPanel";

const messageOf = (res: { error?: unknown }) =>
  (res.error && isFetchBaseQueryError(res.error as never)
    ? ((res.error as { data?: ErrorResponse }).data as ErrorResponse)?.error
    : "") || DEFAULT_ERROR_MESSAGE;

/** Admins: check people in at the door */
const EventCheckIn = ({
  event,
  open,
  setOpen,
}: {
  event: AdminEvent;
  open: boolean;
  setOpen: (open: boolean) => void;
}) => {
  const [find] = useFindTicketsMutation();

  const [update] = useUpdateEventRegistrationMutation();

  return (
    <DialogModal
      open={open}
      setOpen={setOpen}
      title="Check people in"
      description={event.title}
      icon={ScanBarcode}
      size="md"
    >
      <CheckInPanel
        find={async (by) => {
          const res = await find({ id: event._id, ...by });

          return "error" in res
            ? { error: messageOf(res) }
            : { ok: res.data?.data || [] };
        }}
        checkIn={async (person, method) => {
          const res = await update({
            id: event._id,
            registrationId: person._id,
            body: { attended: true, method },
          });

          return "error" in res || !res.data?.data
            ? { error: messageOf(res) }
            : { ok: res.data.data };
        }}
      />
    </DialogModal>
  );
};

export default EventCheckIn;
