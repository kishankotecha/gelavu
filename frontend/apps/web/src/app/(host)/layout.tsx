"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { HostSidebar } from "@/components/layout/HostSidebar";
import { useAuth } from "@/hooks/useAuth";

export default function HostLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();

  const isAuthorized =
    !!user &&
    (user.role === "HOST" ||
      user.role === "ADMIN" ||
      user.roles?.includes("HOST") === true);

  useEffect(() => {
    if (!isAuthorized) {
      const target = pathname && pathname.startsWith("/host") ? pathname : "/host";
      router.replace(`/login?role=host&next=${encodeURIComponent(target)}`);
    }
  }, [isAuthorized, pathname, router]);

  if (!isAuthorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-navy text-xs font-semibold text-white/60">
        Redirecting to Host sign in...
      </div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row min-h-screen md:h-screen md:overflow-hidden bg-[#F5F7F6] text-[#0F172A] font-sans antialiased selection:bg-[#10B981]/20 selection:text-[#0F172A]">
      <HostSidebar />
      <div className="flex-1 min-w-0 md:h-screen md:overflow-y-auto overflow-x-hidden">
        {children}
      </div>
    </div>
  );
}
