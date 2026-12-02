"use client";

import Button from "@/components/button";
import { eventDay, eventTime, eventWhen } from "@/utils/club-events";
import React, { useCallback, useEffect, useState } from "react";
import CheckInPanel, { DoorPerson, Outcome } from "./CheckInPanel";

interface DoorInfo {
  helper: string;
  event: { title: string; startsAt: string; endsAt: string; location: string };
  opensAt: string;
  closesAt: string;
  state: "early" | "over" | "ready" | "other_phone" | "locked" | "pin";
}

const OFFLINE = "Couldn't reach the server. Check your internet and try again.";

const post = async <T,>(
  path: string,
  body: Record<string, unknown>
): Promise<{ status: number; data?: T; error?: string }> => {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/door/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const json = await res.json().catch(() => null);

    return res.ok && json?.success
      ? { status: res.status, data: json.data }
      : { status: res.status, error: json?.error || OFFLINE };
  } catch {
    return { status: 0, error: OFFLINE };
  }
};

/** This phone's key for a link. The link itself isn't stored. */
const storageKey = (token: string) => `door:${token.slice(0, 12)}`;

const readDevice = (token: string) => {
  try {
    return localStorage.getItem(storageKey(token)) || undefined;
  } catch {
    return undefined;
  }
};

/** A helper's check-in screen: link, then PIN, then check people in */
const DoorScreen = () => {
  // After "#", so it's never sent to the website's server
  const [token, setToken] = useState<string | null>(null);

  const [device, setDevice] = useState<string | undefined>();

  const [info, setInfo] = useState<DoorInfo | null>(null);

  const [problem, setProblem] = useState("");

  const [pin, setPin] = useState("");

  const [pinError, setPinError] = useState("");

  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const read = () => {
      const value = window.location.hash.slice(1);

      setInfo(null);
      setProblem("");
      setToken(value);
      setDevice(value ? readDevice(value) : undefined);
    };

    read();

    window.addEventListener("hashchange", read);

    return () => window.removeEventListener("hashchange", read);
  }, []);

  const load = useCallback(async () => {
    if (token === null) return;

    if (!token) {
      setProblem("Open the full link the organiser sent you.");
      return;
    }

    const res = await post<DoorInfo>("open", { token, device });

    if (res.data) {
      setInfo(res.data);
      setProblem("");
    } else {
      setInfo(null);
      setProblem(
        res.status === 400
          ? "This link isn't complete. Ask the organiser to send it again."
          : res.error || OFFLINE
      );
    }
  }, [token, device]);

  useEffect(() => {
    void load();
  }, [load]);

  const unlock = async (e: React.FormEvent) => {
    e.preventDefault();

    setBusy(true);

    setPinError("");

    const res = await post<{ device: string }>("unlock", { token, pin });

    setBusy(false);

    setPin("");

    if (!res.data) {
      setPinError(res.error || OFFLINE);

      // Locked, or taken by another phone
      if (res.status === 401 || res.status === 403) void load();

      return;
    }

    try {
      localStorage.setItem(storageKey(token!), res.data.device);
    } catch {
      // Private browsing: it works until the page is closed
    }

    setDevice(res.data.device);
  };

  /** Turns a reply into the panel's result; a refused phone starts over */
  const outcome = <T,>(res: {
    status: number;
    data?: T;
    error?: string;
  }): Outcome<T> => {
    if (res.data !== undefined) return { ok: res.data };

    if (res.status === 401) void load();

    return { error: res.error || OFFLINE };
  };

  const notice = !info
    ? null
    : info.state === "early"
    ? `Check-in opens ${eventDay(info.opensAt)} at ${eventTime(info.opensAt)}.`
    : info.state === "over"
    ? "Check-in for this event has closed."
    : info.state === "other_phone"
    ? "This link is already in use on another phone. Ask the organiser for a new link."
    : info.state === "locked"
    ? "Too many wrong PINs. Ask the organiser for a new link."
    : null;

  return (
    <main className="min-h-screen bg-[#f5f5f4] text-black font-gabarito">
      <div className="mx-auto max-w-[520px] px-4 py-6">
        <header className="rounded-[22px] bg-default-black text-white p-5 mb-4">
          <p className="text-[12px] text-default-tertiary">
            SEN-SEI Fitness check-in
          </p>
          <h1 className="text-[24px] font-bold leading-tight break-words">
            {info?.event.title || "Event check-in"}
          </h1>
          {info && (
            <p className="text-[13px] text-white/70 mt-1">
              {eventWhen(info.event.startsAt, info.event.endsAt)}
              <br />
              {info.event.location} · {info.helper}
            </p>
          )}
        </header>

        <section className="rounded-[22px] bg-white border border-gray-200 p-5">
          {problem ? (
            <div className="text-center">
              <p className="text-[15px] font-semibold mb-4">{problem}</p>
              <Button label="Try again" fullRadius onClick={() => void load()} />
            </div>
          ) : !info ? (
            <div className="h-24 rounded-[14px] bg-gray-100 animate-pulse" />
          ) : notice ? (
            <div className="text-center">
              <p className="text-[16px] font-semibold mb-4">{notice}</p>
              <Button
                label="Check again"
                variant="outlined"
                color="black"
                fullRadius
                onClick={() => void load()}
              />
            </div>
          ) : info.state === "pin" ? (
            <form onSubmit={unlock} className="text-center">
              <label htmlFor="door-pin" className="text-[18px] font-bold">
                Enter your 6-digit PIN
              </label>
              <p className="text-[13px] text-gray-500 mt-1 mb-4">
                The link will then work only on this phone.
              </p>
              <input
                id="door-pin"
                inputMode="numeric"
                autoComplete="off"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                className="w-full h-16 rounded-[16px] border border-gray-300 text-center font-mono text-[32px] tracking-[0.3em] outline-none focus:border-default focus:ring-4 focus:ring-default/20"
              />
              {pinError && (
                <p role="alert" className="mt-3 text-[14px] font-semibold text-rose-700">
                  {pinError}
                </p>
              )}
              <div className="mt-4">
                <Button
                  type="submit"
                  label="Start checking in"
                  size="lg"
                  fullWidth
                  fullRadius
                  loading={busy}
                  disabled={pin.length !== 6 || busy}
                />
              </div>
            </form>
          ) : (
            <CheckInPanel
              find={async (by) =>
                outcome(await post<DoorPerson[]>("find", { token, device, ...by }))
              }
              checkIn={async (person, method) =>
                outcome(
                  await post<DoorPerson>("check-in", {
                    token,
                    device,
                    registrationId: person._id,
                    method,
                  })
                )
              }
            />
          )}
        </section>
      </div>
    </main>
  );
};

export default DoorScreen;
