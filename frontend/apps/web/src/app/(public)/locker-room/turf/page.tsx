import type { Metadata } from "next";
import { TurfWarsPage } from "@/features/locker-room";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: `Turf Wars — The Locker Room | ${siteConfig.name}`,
  description:
    "Neighbourhood vs city. Verified tournament wins paint the map. Crown the turf of the month.",
};

export default function LockerTurfRoute() {
  return (
    <main className="w-full min-h-screen bg-transparent text-white py-8 sm:py-12">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <TurfWarsPage />
      </div>
    </main>
  );
}