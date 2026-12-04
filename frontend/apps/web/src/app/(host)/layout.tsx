import React from "react";
import { HostSidebar } from "@/components/layout/HostSidebar";

export default function HostLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col md:flex-row min-h-screen md:h-screen md:overflow-hidden bg-[#F5F7F6] text-[#0F172A] font-sans antialiased selection:bg-[#10B981]/20 selection:text-[#0F172A]">
      <HostSidebar />
      <div className="flex-1 min-w-0 md:h-screen md:overflow-y-auto overflow-x-hidden">
        {children}
      </div>
    </div>
  );
}
