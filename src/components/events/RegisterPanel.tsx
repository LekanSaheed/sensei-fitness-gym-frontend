"use client";

import Button from "@/components/button";
import { DEFAULT_ERROR_MESSAGE } from "@/constants";
import { LOGIN, PUBLIC_EVENTS } from "@/constants/routes";
import { fetchUser } from "@/hooks/useLogin";
import {
  useGetMyRegistrationsQuery,
  useRegisterForEventMutation,
} from "@/redux/api-slices/events.slice";
import { ErrorResponse } from "@/types";
import { PublicEvent } from "@/types/Event";
import IUser from "@/types/User";
import { isFetchBaseQueryError } from "@/utils";
import { CLOSED_LABELS, eventDay, eventTime } from "@/utils/club-events";
import FormatNumber from "@/utils/format-number";
import TicketQr from "./TicketQr";
import { TickCircle } from "iconsax-react";
import Cookies from "js-cookie";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";

const CLOSED_TEXT: Record<NonNullable<PublicEvent["closedReason"]>, string> = {
  cancelled: "This event has been cancelled.",
  unavailable: "This event isn't available.",
  started: "This event has already started.",
  deadline: "Registration for this event has closed.",
  full: "All the spots have been taken.",
};

const field =
  "w-full rounded-[14px] border border-white/15 bg-white/5 px-4 py-3 text-[15px] text-white placeholder:text-white/35 outline-none focus:border-default";

const Ticket = ({
  title,
  text,
  code,
  footer,
}: {
  title: string;
  text: string;
  code: string;
  footer: string;
}) => (
  <div className="text-center" role="status">
    <TickCircle size={52} color="var(--color-emerald-500)" variant="Bold" className="mx-auto" />
    <p className="font-league uppercase text-[32px] leading-none mt-2 break-words">
      {title}
    </p>
    <p className="text-[13px] text-white/60 mt-2">{text}</p>
    <div className="mt-3">
      <TicketQr code={code} />
    </div>
    <p className="text-[12px] text-white/50 mt-3">{footer}</p>
  </div>
);

/**
 * Register as a member (one tap) or a guest (short form). Members can also
 * register someone else.
 */
const RegisterPanel = ({ event }: { event: PublicEvent }) => {
  // undefined = still checking whether someone is logged in
  const [member, setMember] = useState<IUser | null | undefined>(undefined);

  useEffect(() => {
    const token = Cookies.get("access_token");

    if (!token) {
      setMember(null);
      return;
    }

    let stale = false;

    fetchUser(token)
      .then((res) => !stale && setMember(res?.success ? res.data : null))
      .catch(() => !stale && setMember(null));

    return () => {
      stale = true;
    };
  }, []);

  const mine = useGetMyRegistrationsQuery(null, {
    skip: !member,
    refetchOnMountOrArgChange: true,
  });

  const regs = (mine.data?.data || []).filter((r) => r.event === event._id);

  const myReg = regs.find((r) => !r.forOther);

  const others = regs.filter((r) => r.forOther);

  const [who, setWho] = useState<"me" | "other">("me");

  // The person just registered by a member
  const [added, setAdded] = useState<{ name: string; code: string } | null>(
    null
  );

  const [register, { isLoading }] = useRegisterForEventMutation();

  const [form, setForm] = useState({ name: "", email: "", phone: "" });

  const [ticket, setTicket] = useState("");

  const [leaving, setLeaving] = useState(false);

  const router = useRouter();

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();

    const forOther = !!member && who === "other";

    const res = await register({
      id: event._id,
      expectedFee: event.fee,
      ...(forOther ? { ...form, forSomeoneElse: true } : member ? {} : form),
    });

    if ("error" in res && isFetchBaseQueryError(res.error)) {
      toast.error(
        (res.error.data as ErrorResponse)?.error || DEFAULT_ERROR_MESSAGE
      );

      // Show the latest price and spots
      router.refresh();

      return;
    }

    const result = res.data?.data;

    if (result?.authorizationUrl) {
      setLeaving(true);

      window.location.href = result.authorizationUrl;
    } else if (result?.ticketCode && forOther) {
      setAdded({ name: form.name.trim(), code: result.ticketCode });

      setForm({ name: "", email: "", phone: "" });

      router.refresh();
    } else if (result?.ticketCode) {
      setTicket(result.ticketCode);

      router.refresh();
    } else {
      toast.error(DEFAULT_ERROR_MESSAGE);
    }
  };

  const code =
    ticket || (myReg?.status === "confirmed" ? myReg.ticketCode : "");

  const price = event.requiresFee ? FormatNumber.ngnAmount(event.fee) : "Free";

  const cta = event.requiresFee ? `Register and pay ${price}` : "Register";

  const checking = member === undefined || (!!member && mine.isLoading);

  const resuming = myReg?.status === "pending";

  const forOther = !!member && who === "other";

  const cancelled = event.closedReason === "cancelled";

  const detailsForm = (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <label className="text-[13px] text-white/70">
        {forOther ? "Their full name" : "Full name"}
        <input
          className={`${field} mt-1`}
          autoComplete={forOther ? "off" : "name"}
          required
          minLength={2}
          maxLength={80}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
      </label>
      <label className="text-[13px] text-white/70">
        {forOther ? "Their email" : "Email"}
        <input
          className={`${field} mt-1`}
          type="email"
          autoComplete={forOther ? "off" : "email"}
          required
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
      </label>
      <label className="text-[13px] text-white/70">
        {forOther ? "Their phone number" : "Phone number"}
        <input
          className={`${field} mt-1`}
          type="tel"
          autoComplete={forOther ? "off" : "tel"}
          required
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
        />
      </label>
      <Button
        type="submit"
        label={cta}
        size="lg"
        fullWidth
        fullRadius
        loading={isLoading || leaving}
        disabled={isLoading || leaving}
      />
      {forOther ? (
        <p className="text-center text-[12px] text-white/50">
          We&apos;ll email their ticket to both of you.
        </p>
      ) : (
        <p className="text-center text-[13px] text-white/60">
          Already a member?{" "}
          <Link
            href={`${LOGIN}?return_url=${PUBLIC_EVENTS}/${event.slug}`}
            className="font-semibold text-default"
          >
            Log in
          </Link>
        </p>
      )}
    </form>
  );

  return (
    <aside className="rounded-[24px] border border-white/10 bg-white/[0.05] p-5 md:p-6">
      <div className="flex items-end justify-between gap-3 pb-4 mb-4 border-b border-white/10">
        <div>
          <p className="text-[12px] text-white/60">Price</p>
          <p className="font-league text-[40px] leading-none">{price}</p>
        </div>
        <p className="text-[13px] text-right text-white/70">
          {event.closedReason
            ? CLOSED_LABELS[event.closedReason]
            : event.spotsLeft === null
            ? "Open to everyone"
            : `${event.spotsLeft} spot${event.spotsLeft === 1 ? "" : "s"} left`}
        </p>
      </div>

      {member && !cancelled && (
        <div
          role="group"
          aria-label="Who are you registering?"
          className="grid grid-cols-2 gap-1 rounded-full bg-white/10 p-1 mb-5"
        >
          {(
            [
              ["me", "For me"],
              ["other", "For someone else"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={who === value}
              disabled={isLoading || leaving}
              onClick={() => {
                setWho(value);
                setAdded(null);
              }}
              className={`rounded-full px-3 py-2 text-[13px] font-semibold transition ${
                who === value
                  ? "bg-default text-white"
                  : "text-white/70 hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {checking ? (
        <div className="h-[52px] rounded-full bg-white/10 animate-pulse" />
      ) : forOther && !cancelled ? (
        added ? (
          <>
            <Ticket
              title={`${added.name} is going`}
              text="Their ticket"
              code={added.code}
              footer="We've emailed it to both of you."
            />
            <button
              type="button"
              onClick={() => setAdded(null)}
              className="mt-4 w-full text-[14px] font-semibold text-default"
            >
              Register another person
            </button>
          </>
        ) : event.closedReason ? (
          <p className="text-[15px] text-white/80">
            {CLOSED_TEXT[event.closedReason]}
          </p>
        ) : (
          detailsForm
        )
      ) : code && !cancelled ? (
        <Ticket
          title="You're going"
          text="Show this QR code or ticket code when you arrive"
          code={code}
          footer="We've also sent it to your email."
        />
      ) : event.closedReason && (!resuming || cancelled) ? (
        <p className="text-[15px] text-white/80">
          {CLOSED_TEXT[event.closedReason]}
        </p>
      ) : member ? (
        <div>
          <p className="text-[14px] text-white/70 mb-4">
            {resuming
              ? "We're holding your spot. Finish paying to confirm it."
              : `Registering as ${member.firstname} ${member.lastname}.`}
          </p>
          <Button
            label={resuming ? `Continue to pay ${price}` : cta}
            size="lg"
            fullWidth
            fullRadius
            loading={isLoading || leaving}
            disabled={isLoading || leaving}
            onClick={() => submit()}
          />
        </div>
      ) : (
        detailsForm
      )}

      {forOther && !cancelled && others.length > 0 && (
        <div className="mt-5 pt-4 border-t border-white/10">
          <p className="text-[13px] text-white/60 mb-2">
            People you&apos;ve registered
          </p>
          <ul className="flex flex-col gap-2">
            {others.map((r) => (
              <li
                key={r._id}
                className="flex items-center justify-between gap-3 text-[14px]"
              >
                <span className="min-w-0 truncate">{r.name}</span>
                {r.status === "confirmed" ? (
                  <Link
                    href={`${PUBLIC_EVENTS}/ticket/${r.ticketCode}`}
                    className="shrink-0 font-semibold text-default"
                  >
                    View ticket
                  </Link>
                ) : r.authorizationUrl ? (
                  <a
                    href={r.authorizationUrl}
                    className="shrink-0 font-semibold text-default"
                  >
                    Finish paying
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      )}

      {event.requiresFee && (!code || forOther) && !event.closedReason && (
        <p className="text-center text-[12px] text-white/45 mt-4">
          You&apos;ll pay securely with Paystack. The spot is held for 30
          minutes.
        </p>
      )}
      {event.registrationDeadline &&
        !event.closedReason &&
        (!code || forOther) && (
        <p className="text-center text-[12px] text-white/45 mt-2">
          Register by {eventDay(event.registrationDeadline)},{" "}
          {eventTime(event.registrationDeadline)}
        </p>
      )}
    </aside>
  );
};

export default RegisterPanel;
