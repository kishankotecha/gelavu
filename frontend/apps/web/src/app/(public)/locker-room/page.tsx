import type { Metadata } from "next";
import { LockerRoomHub } from "@/features/locker-room";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: `The Locker Room — Community you earn | ${siteConfig.name}`,
  description:
    "No open chat. Talk is earned through verified matches. Respect, Turf Wars, and time-boxed Lounges — community from results, reputation, and rivalry.",
};

export default function LockerRoomPage() {
  return (
    <main className="w-full min-h-screen bg-transparent text-[#eef0f3] py-6 sm:py-10">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <LockerRoomHub />
      </div>
    </main>
  );
}