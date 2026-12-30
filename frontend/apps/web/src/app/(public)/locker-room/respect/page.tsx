import type { Metadata } from "next";
import { RespectPage } from "@/features/locker-room";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: `Respect — The Locker Room | ${siteConfig.name}`,
  description:
    "A second ranking next to Elo. Tap up to two Respect tags after matches you actually played.",
};

export default function LockerRespectRoute() {
  return (
    <main className="w-full min-h-screen bg-transparent text-white py-8 sm:py-12">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <RespectPage />
      </div>
    </main>
  );
}