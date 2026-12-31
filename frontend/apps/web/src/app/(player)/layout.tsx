import React from "react";
import { GelavuFooter } from "@/components/layout/GelavuFooter";
import "@/features/home/gelavuLanding.css";

export default function PlayerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="nh-public-shell bg-[#06070a] text-[#eef0f3] min-h-screen flex flex-col">
      <div className="flex-1 pt-[72px]">{children}</div>
      <GelavuFooter />
    </div>
  );
}
