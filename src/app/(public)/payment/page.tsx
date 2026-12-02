"use client";

import Button from "@/components/button";
import SectionLoader from "@/components/SectionLoader";
import { DASHBOARD, PUBLIC_EVENTS } from "@/constants/routes";
import { useActivateSubQuery } from "@/redux/api-slices/subscription.slice";
import { Clock, CloseCircle, TickCircle } from "iconsax-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import React from "react";
import moment from "moment";

const PaymentConfirmationPage = () => {
  const searchParams = useSearchParams();

  const ref = searchParams.get("reference")?.toString() || "";

  const { isLoading, isFetching, isError, refetch, data } = useActivateSubQuery(
    ref,
    {
      skip: !ref,
    }
  );

  const status = data?.data?.status;

  const event = data?.data?.event;

  const noSpot = !!event && data?.data?.registrationStatus !== "confirmed";

  const loading = isLoading || isFetching;

  if (!ref) {
    return <div>No reference found, please exit this page</div>;
  }

  return (
    <div>
      <SectionLoader loading={loading} error={isError} refetch={refetch} />

      {!loading && !isError && (
        <div className="flex items-center h-[300px] flex-col justify-center">
          {React.createElement(
            status === "success" && !noSpot
              ? TickCircle
              : status === "failed"
              ? CloseCircle
              : Clock,
            {
              color:
                status === "success" && !noSpot
                  ? "green"
                  : status === "failed"
                  ? "red"
                  : "yellow",
              size: 80,
            }
          )}
          {status !== "success" && (
            <p className="mt-4 max-w-[340px] px-4 text-center text-[14px]">
              {status === "failed"
                ? "Your payment didn't go through. Please try again."
                : "We haven't received your payment yet. If you've just paid, wait a moment and refresh this page."}
            </p>
          )}
          {status === "success" && event && (
            <>
              <p className="mt-4 max-w-[340px] px-4 text-center text-[14px]">
                {noSpot
                  ? `We received your payment, but there was no spot left for ${event.title}. Our team will contact you about a refund.`
                  : `You're going to ${event.title}! We've emailed your ticket code.`}
              </p>
              <Link href={`${PUBLIC_EVENTS}/${event.slug}`} className="mt-4">
                <Button label="View event" variant="outlined" />
              </Link>
            </>
          )}
          {status === "success" && data?.data?.scheduled && data.data.startDate && (
            <p className="mt-4 max-w-[320px] text-center text-[14px]">
              Payment received. Your new plan will start on{" "}
              <strong>{moment(data.data.startDate).format("ddd, D MMM YYYY")}</strong>,
              when your current plan ends.
            </p>
          )}
          {status === "success" && !event && (
            <Link href={DASHBOARD} className="mt-4">
              <Button label="Go to dashboard" variant="outlined" />
            </Link>
          )}
        </div>
      )}
    </div>
  );
};

export default PaymentConfirmationPage;
