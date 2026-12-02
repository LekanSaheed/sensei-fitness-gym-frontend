"use client";

import Button from "@/components/button";
import { AttendMethod, RegistrationStatus } from "@/types/Event";
import { eventTime } from "@/utils/club-events";
import { TickCircle } from "iconsax-react";
import React, { useRef, useState } from "react";
import QrCamera from "./QrCamera";
import { TICKET_PREFIX } from "./TicketQr";

export type CheckInMethod = Exclude<AttendMethod, "manual">;

export interface DoorPerson {
  _id: string;
  name: string;
  email: string;
  ticketCode?: string;
  registeredByName?: string;
  status: RegistrationStatus;
  attendedAt: string | null;
}

export type Outcome<T> = { ok: T } | { error: string };

const TABS: { value: CheckInMethod; label: string }[] = [
  { value: "qr", label: "QR code" },
  { value: "code", label: "Ticket code" },
  { value: "email", label: "Email" },
];

/** Why someone can't be checked in, or null when they can */
const blocked = (r: DoorPerson) => {
  if (r.attendedAt) return `Already checked in at ${eventTime(r.attendedAt)}`;

  if (r.status === "confirmed") return null;

  return {
    pending: "Hasn't finished paying",
    expired: "Didn't pay in time",
    cancelled: "Registration cancelled",
    needs_attention: "Paid, but there was no spot",
  }[r.status];
};

/** Find someone by QR code, ticket code or email, then check them in */
const CheckInPanel = ({
  find,
  checkIn,
}: {
  find: (by: { code: string } | { email: string }) => Promise<Outcome<DoorPerson[]>>;
  checkIn: (
    person: DoorPerson,
    method: CheckInMethod
  ) => Promise<Outcome<DoorPerson>>;
}) => {
  const [method, setMethod] = useState<CheckInMethod>("qr");

  const [text, setText] = useState("");

  const [people, setPeople] = useState<DoorPerson[]>([]);

  const [error, setError] = useState("");

  const [busy, setBusy] = useState("");

  const [finding, setFinding] = useState(false);

  // The camera reports the same code many times a second
  const looking = useRef(false);

  const clear = () => {
    setPeople([]);
    setError("");
    setText("");
  };

  const lookUp = async (value: string, by: CheckInMethod) => {
    if (looking.current) return;

    looking.current = true;

    setFinding(true);

    setError("");

    const res = await find(by === "email" ? { email: value } : { code: value });

    if ("error" in res) setError(res.error);
    else setPeople(res.ok);

    setFinding(false);

    looking.current = false;
  };

  const scanned = (value: string) => {
    if (looking.current || people.length) return;

    if (!value.startsWith(TICKET_PREFIX)) {
      setError(
        value.startsWith("SENSEI-CHECKIN:")
          ? "That's a gym check-in code, not an event ticket."
          : "That isn't an event ticket."
      );
      return;
    }

    navigator.vibrate?.(80);

    void lookUp(value, "qr");
  };

  const confirm = async (person: DoorPerson) => {
    setBusy(person._id);

    setError("");

    const res = await checkIn(person, method);

    setBusy("");

    if ("error" in res) {
      setError(res.error);
      return;
    }

    setPeople((list) => list.map((x) => (x._id === res.ok._id ? res.ok : x)));
  };

  const allDone = people.length > 0 && people.every((p) => p.attendedAt);

  return (
    <div>
      {people.length === 0 && (
        <>
          <div
            role="group"
            aria-label="How to find the person"
            className="grid grid-cols-3 gap-1 rounded-full bg-gray-100 p-1 mb-4"
          >
            {TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                aria-pressed={method === t.value}
                onClick={() => {
                  clear();
                  setMethod(t.value);
                }}
                className={`rounded-full py-2 text-[13px] font-semibold ${
                  method === t.value ? "bg-default text-white" : "text-gray-600"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {method === "qr" ? (
            <QrCamera onCode={scanned} />
          ) : (
            <form
              key={method}
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();

                if (text.trim()) void lookUp(text.trim(), method);
              }}
            >
              <input
                autoFocus
                aria-label={method === "email" ? "Email" : "Ticket code"}
                type={method === "email" ? "email" : "text"}
                placeholder={
                  method === "email" ? "name@example.com" : "EV-ABCD2345"
                }
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="flex-1 min-w-0 h-11 rounded-[12px] border border-gray-200 px-3 text-[16px] outline-none focus:border-default focus:ring-4 focus:ring-default/15"
              />
              <Button
                type="submit"
                label="Find"
                loading={finding}
                disabled={!text.trim() || finding}
              />
            </form>
          )}
          {method === "email" && (
            <p className="text-[12px] text-gray-500 mt-2">
              Also finds people this email registered.
            </p>
          )}
        </>
      )}

      {error && (
        <p
          role="alert"
          className="mt-3 mb-1 rounded-[12px] bg-rose-50 px-4 py-3 text-[13px] font-semibold text-rose-700"
        >
          {error}
        </p>
      )}

      {people.length > 0 && (
        <>
          <ul className="flex flex-col gap-3 mb-4">
            {people.map((r) => {
              const why = blocked(r);

              return (
                <li
                  key={r._id}
                  className="rounded-[18px] border border-gray-200 p-4"
                >
                  <p className="text-[20px] font-bold leading-tight break-words">
                    {r.name}
                  </p>
                  <p className="text-[13px] text-gray-500 break-words">
                    {r.email}
                    {r.registeredByName &&
                      ` · registered by ${r.registeredByName}`}
                  </p>
                  {r.ticketCode && (
                    <p className="font-mono text-[13px] mt-1">{r.ticketCode}</p>
                  )}
                  <div className="mt-3">
                    {r.attendedAt ? (
                      <p className="inline-flex items-center gap-2 font-semibold text-emerald-700">
                        <TickCircle size={22} color="currentColor" variant="Bold" />
                        {why}
                      </p>
                    ) : why ? (
                      <p className="font-semibold text-rose-700">{why}</p>
                    ) : (
                      <Button
                        label="Check in"
                        fullWidth
                        fullRadius
                        size="lg"
                        loading={busy === r._id}
                        disabled={!!busy}
                        onClick={() => confirm(r)}
                      />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          <Button
            label="Next person"
            fullWidth
            fullRadius
            size="lg"
            variant={allDone ? "contained" : "outlined"}
            color={allDone ? "default" : "black"}
            onClick={clear}
          />
        </>
      )}
    </div>
  );
};

export default CheckInPanel;
