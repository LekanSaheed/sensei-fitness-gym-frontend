import AboutUs from "@/components/landing-page/about-us";
import ArchiveGlimpse from "@/components/landing-page/archive-glimpse";
import EventsGlimpse from "@/components/landing-page/events-glimpse";
import { fetchEvents } from "@/utils/club-events";
import ContactUs from "@/components/landing-page/contact-us";
import GetFamiliar from "@/components/landing-page/get-familiar";
import HeroSection from "@/components/landing-page/hero";
import OurPlans from "@/components/landing-page/our-plans";
import VisionAndMission from "@/components/landing-page/vision-and-mission";
import WhyChooseUs from "@/components/landing-page/why-choose-us";
import { ISubscriptionPlan } from "@/redux/api-slices/subscription.slice";
import { ResponseType } from "@/types";
import { fetchPublicArchive } from "@/utils/archive";
import React from "react";

const HomePage = async () => {
  let data: ResponseType<{ plans: ISubscriptionPlan[] }> = await (
    await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/subscriptions/plans`, {
      next: {
        tags: ["plans"],
      },
    })
  ).json();

  const plans = data?.data?.plans || [];

  const [archive, upcoming] = await Promise.all([
    fetchPublicArchive(4),
    fetchEvents(3),
  ]);

  return (
    <div>
      <HeroSection />
      <WhyChooseUs />
      <AboutUs />
      <VisionAndMission />
      <GetFamiliar />
      <EventsGlimpse events={upcoming.events} total={upcoming.total} />
      <ArchiveGlimpse events={archive.events} total={archive.total} />
      <OurPlans plans={plans} />
      <ContactUs />
    </div>
  );
};

export default HomePage;
