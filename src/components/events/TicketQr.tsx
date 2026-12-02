"use client";

import React from "react";
import { QRCode } from "react-qrcode-logo";

/** Lets the door scanner tell event tickets from member check-in codes */
export const TICKET_PREFIX = "SENSEI-EVENT:";

/** A ticket's QR code, with the code written underneath */
const TicketQr = ({ code, size = 180 }: { code: string; size?: number }) => (
  <div className="inline-block rounded-[18px] bg-white p-4 text-center">
    <div role="img" aria-label={`QR code for ticket ${code}`}>
      <QRCode
        value={`${TICKET_PREFIX}${code}`}
        size={size}
        ecLevel="M"
        quietZone={4}
        bgColor="#ffffff"
        fgColor="#000000"
      />
    </div>
    <p className="mt-1 font-mono text-[17px] font-bold tracking-wider text-black">
      {code}
    </p>
  </div>
);

export default TicketQr;
