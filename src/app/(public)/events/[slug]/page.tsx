import RegisterPanel from "@/components/events/RegisterPanel";
import { PUBLIC_EVENTS } from "@/constants/routes";
import { eventWhen, fetchEvent } from "@/utils/club-events";
import { cldImage } from "@/utils/images";
import { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import React from "react";

type Props = { params: Promise<{ slug: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const event = await fetchEvent((await params).slug);

  if (!event) return { title: "Event not found | SEN-SEI Fitness" };

  return {
    title: `${event.title} | SEN-SEI Fitness`,
    description:
      event.description.slice(0, 160) || `${event.title} at SEN-SEI Fitness.`,
    openGraph: event.coverImage
      ? { images: [cldImage(event.coverImage.url, { width: 1200, height: 630 })] }
      : undefined,
  };
};

const EventPage = async ({ params }: Props) => {
  const event = await fetchEvent((await params).slug);

  if (!event) notFound();

  return (
    <section className="px-4 pt-8 pb-24 md:pt-12">
      <div className="container mx-auto max-w-7xl">
        <Link
          href={PUBLIC_EVENTS}
          className="inline-flex items-center gap-2 text-[13px] text-white/60 hover:text-default mb-6"
        >
          <span aria-hidden>←</span> All events
        </Link>

        <div className="grid lg:grid-cols-[minmax(0,1fr)_380px] gap-8 lg:gap-12 items-start">
          <div>
            {event.coverImage && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={cldImage(event.coverImage.url, { width: 1400, height: 787 })}
                alt=""
                className="w-full aspect-video object-cover rounded-[24px] border border-white/10 mb-8"
              />
            )}
            {event.status === "cancelled" && (
              <p className="mb-4 rounded-[14px] bg-rose-500/15 border border-rose-400/40 px-4 py-3 font-semibold text-rose-200">
                This event has been cancelled.
              </p>
            )}
            <h1 className="font-league uppercase leading-[0.95] tracking-tight text-[46px] md:text-[64px] lg:text-[76px] break-words">
              {event.title}
            </h1>
            <dl className="mt-5 grid sm:grid-cols-2 gap-4 text-[15px]">
              <div>
                <dt className="text-[12px] text-default">When</dt>
                <dd>{eventWhen(event.startsAt, event.endsAt)}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-default">Where</dt>
                <dd>{event.location}</dd>
              </div>
            </dl>
            {event.description && (
              <p className="mt-6 text-[15px] md:text-[16px] text-white/70 leading-relaxed whitespace-pre-line break-words">
                {event.description}
              </p>
            )}
          </div>

          <div className="lg:sticky lg:top-[110px]">
            <RegisterPanel event={event} />
          </div>
        </div>
      </div>
    </section>
  );
};

export default EventPage;
