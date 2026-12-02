import DoorScreen from "@/components/events/DoorScreen";
import { Metadata } from "next";
import React from "react";

// Private links: keep them out of search engines and other sites' logs
export const metadata: Metadata = {
  title: "Event check-in | SEN-SEI Fitness",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const DoorPage = () => <DoorScreen />;

export default DoorPage;
