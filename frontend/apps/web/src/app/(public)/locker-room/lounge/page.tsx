import type { Metadata } from "next";
import { LoungePage } from "@/features/locker-room";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: `The Lounge — The Locker Room | ${siteConfig.name}`,
  description:
    "Time-boxed tournament chat for confirmed players only. Quick phrases first. Closes 48 hours after the event.",
};

export default function LockerLoungeRoute() {
  return (
    <main className="w-full min-h-screen bg-navy text-white py-8 sm:py-12">
      <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <LoungePage />
      </div>
    </main>
  );
}