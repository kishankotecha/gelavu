import type { Metadata } from "next";
import { LoungePanel } from "@/features/locker-room/LoungePanel";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: `The Lounge — The Locker Room | ${siteConfig.name}`,
  description:
    "Time-boxed tournament chat for confirmed players only. Quick phrases first. Closes 48 hours after the event.",
};

export default function LockerLoungeRoute() {
  return (
    <main className="w-full min-h-screen bg-transparent text-[#eef0f3] py-6 sm:py-10">
      <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        <a
          href="/locker-room"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#3F3F46] hover:text-[#0A0A0A]"
        >
          ← Back to Locker Room
        </a>
        <LoungePanel />
      </div>
    </main>
  );
}