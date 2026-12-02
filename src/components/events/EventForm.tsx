"use client";

import Button from "@/components/button";
import FormCard from "@/components/FormCard";
import Input from "@/components/input";
import TextArea from "@/components/textarea";
import { Switch } from "@/components/ui/switch";
import { AdminEvent, EventInput } from "@/types/Event";
import { fromLocalInput, toLocalInput } from "@/utils/club-events";
import { cldImage } from "@/utils/images";
import { GalleryAdd } from "iconsax-react";
import React, { useState } from "react";
import CoverPicker from "./CoverPicker";

const SwitchRow = ({
  title,
  text,
  checked,
  onChange,
}: {
  title: string;
  text: string;
  checked: boolean;
  onChange: (on: boolean) => void;
}) => (
  <label className="flex items-center justify-between gap-4 rounded-[14px] border border-gray-200 p-3.5 mb-4 cursor-pointer">
    <span>
      <span className="block text-[13px] font-semibold">{title}</span>
      <span className="block text-[12px] text-gray-500">{text}</span>
    </span>
    <Switch checked={checked} onCheckedChange={onChange} aria-label={title} />
  </label>
);

/** Create or edit an event */
const EventForm = ({
  event,
  loading,
  onSubmit,
}: {
  event?: AdminEvent;
  loading: boolean;
  onSubmit: (body: EventInput) => void;
}) => {
  const [form, setForm] = useState({
    title: event?.title || "",
    description: event?.description || "",
    cover: event?.coverImage || (null as { _id: string; url: string } | null),
    startsAt: toLocalInput(event?.startsAt || null),
    endsAt: toLocalInput(event?.endsAt || null),
    location: event?.location || "SEN-SEI Fitness",
    limited: !!event?.capacity,
    capacity: event?.capacity ? String(event.capacity) : "",
    deadline: toLocalInput(event?.registrationDeadline || null),
    requiresFee: event?.requiresFee || false,
    fee: event?.fee ? String(event.fee) : "",
    published: event?.status === "published",
  });

  const [picking, setPicking] = useState(false);

  const set = (patch: Partial<typeof form>) => setForm({ ...form, ...patch });

  const isWhole = (v: string, min: number) =>
    /^\d+$/.test(v) && Number(v) >= min;

  const errors = {
    endsAt:
      form.startsAt && form.endsAt && form.endsAt <= form.startsAt
        ? "Must be after the start"
        : undefined,
    deadline:
      form.deadline && form.startsAt && form.deadline > form.startsAt
        ? "Must be before the event starts"
        : undefined,
    capacity:
      form.limited && form.capacity && !isWhole(form.capacity, 1)
        ? "Enter a whole number"
        : undefined,
    fee:
      form.requiresFee && form.fee && !isWhole(form.fee, 100)
        ? "Enter at least ₦100, without kobo"
        : undefined,
  };

  const ready =
    form.title.trim().length >= 2 &&
    form.location.trim().length >= 2 &&
    !!form.startsAt &&
    !!form.endsAt &&
    (!form.limited || !!form.capacity) &&
    (!form.requiresFee || !!form.fee) &&
    !Object.values(errors).some(Boolean);

  const submit = () =>
    onSubmit({
      title: form.title.trim(),
      description: form.description.trim(),
      coverImage: form.cover?._id || null,
      startsAt: fromLocalInput(form.startsAt),
      endsAt: fromLocalInput(form.endsAt),
      location: form.location.trim(),
      capacity: form.limited ? Number(form.capacity) : null,
      registrationDeadline: form.deadline ? fromLocalInput(form.deadline) : null,
      requiresFee: form.requiresFee,
      fee: form.requiresFee ? Number(form.fee) : 0,
      status: form.published ? "published" : "draft",
    });

  return (
    <FormCard title="Event details">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (ready && !loading) submit();
        }}
      >
        <div className="grid lg:grid-cols-[280px_minmax(0,1fr)] gap-6">
          <div>
            <button
              type="button"
              onClick={() => setPicking(true)}
              className="group relative block w-full aspect-[4/3] rounded-[18px] overflow-hidden border border-dashed border-gray-300 bg-gray-50 hover:border-default"
            >
              {form.cover ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={cldImage(form.cover.url, { width: 640, height: 480 })}
                    alt="Event cover"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-black/60 text-white text-[12px] font-semibold py-2">
                    Change photo
                  </span>
                </>
              ) : (
                <span className="flex h-full flex-col items-center justify-center gap-2 text-[13px] text-gray-500">
                  <GalleryAdd size={30} color="var(--color-default)" variant="Bulk" />
                  Add a cover photo
                </span>
              )}
            </button>
            {form.cover && (
              <button
                type="button"
                onClick={() => set({ cover: null })}
                className="mt-2 text-[12px] font-semibold text-rose-600"
              >
                Remove photo
              </button>
            )}
          </div>

          <div className="min-w-0">
            <Input
              label="Event name"
              placeholder="e.g. Cardio Groove"
              value={form.title}
              maxLength={120}
              onChange={(e) => set({ title: e.target.value })}
            />
            <div className="grid sm:grid-cols-2 gap-x-4">
              <Input
                label="Starts (Lagos time)"
                type="datetime-local"
                value={form.startsAt}
                onChange={(e) => set({ startsAt: e.target.value })}
              />
              <Input
                label="Ends (Lagos time)"
                type="datetime-local"
                value={form.endsAt}
                error={errors.endsAt}
                onChange={(e) => set({ endsAt: e.target.value })}
              />
            </div>
            <Input
              label="Location"
              value={form.location}
              maxLength={200}
              onChange={(e) => set({ location: e.target.value })}
            />
            <TextArea
              label="Description (optional)"
              placeholder="What's happening, what to bring…"
              rows={4}
              maxLength={5000}
              value={form.description}
              onChange={(e) => set({ description: e.target.value })}
            />
            <Input
              label="Registration closes (optional)"
              type="datetime-local"
              value={form.deadline}
              error={errors.deadline}
              onChange={(e) => set({ deadline: e.target.value })}
            />

            <SwitchRow
              title="Registration fee"
              text={
                form.requiresFee
                  ? "People pay online to get a spot."
                  : "This event is free."
              }
              checked={form.requiresFee}
              onChange={(on) => set({ requiresFee: on })}
            />
            {form.requiresFee && (
              <Input
                label="Fee per person (₦)"
                inputMode="numeric"
                placeholder="e.g. 5000"
                value={form.fee}
                error={errors.fee}
                onChange={(e) => set({ fee: e.target.value })}
              />
            )}

            <SwitchRow
              title="Limit the number of spots"
              text={
                form.limited
                  ? "Registration closes when the spots are gone."
                  : "Anyone can register."
              }
              checked={form.limited}
              onChange={(on) => set({ limited: on })}
            />
            {form.limited && (
              <Input
                label="Number of spots"
                inputMode="numeric"
                value={form.capacity}
                error={errors.capacity}
                onChange={(e) => set({ capacity: e.target.value })}
              />
            )}

            <SwitchRow
              title="Published"
              text={
                form.published
                  ? "Everyone can see this event."
                  : "Draft: only admins can see it."
              }
              checked={form.published}
              onChange={(on) => set({ published: on })}
            />

            <div className="flex justify-end">
              <Button
                type="submit"
                label={event ? "Save changes" : "Create event"}
                fullRadius
                loading={loading}
                disabled={!ready || loading}
              />
            </div>
          </div>
        </div>
      </form>

      <CoverPicker
        open={picking}
        setOpen={setPicking}
        onPick={(cover) => set({ cover })}
      />
    </FormCard>
  );
};

export default EventForm;
