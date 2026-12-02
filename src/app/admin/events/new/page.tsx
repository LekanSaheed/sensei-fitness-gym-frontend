"use client";

import EventForm from "@/components/events/EventForm";
import { DEFAULT_ERROR_MESSAGE } from "@/constants";
import { ADMIN_EVENTS } from "@/constants/routes";
import { useCreateEventMutation } from "@/redux/api-slices/events.slice";
import { ErrorResponse } from "@/types";
import { EventInput } from "@/types/Event";
import { isFetchBaseQueryError } from "@/utils";
import { useRouter } from "next/navigation";
import React from "react";
import toast from "react-hot-toast";

const NewEventPage = () => {
  const [create, { isLoading }] = useCreateEventMutation();

  const router = useRouter();

  const submit = async (body: EventInput) => {
    const res = await create(body);

    if ("error" in res && isFetchBaseQueryError(res.error)) {
      toast.error(
        (res.error.data as ErrorResponse)?.error || DEFAULT_ERROR_MESSAGE
      );
    } else if (res.data?.success && res.data.data) {
      toast.success("Event created");

      fetch("/admin/api/revalidate?tag=events").catch(() => null);

      router.replace(`${ADMIN_EVENTS}/${res.data.data._id}`);
    } else {
      toast.error(DEFAULT_ERROR_MESSAGE);
    }
  };

  return <EventForm loading={isLoading} onSubmit={submit} />;
};

export default NewEventPage;
