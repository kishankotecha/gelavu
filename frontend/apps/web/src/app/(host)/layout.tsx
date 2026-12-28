"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { HostSidebar } from "@/components/layout/HostSidebar";
import { useAuth } from "@/hooks/useAuth";
import { profileApi } from "@/lib/api";

export default function HostLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [checkingPayment, setCheckingPayment] = useState(true);
  const [hasHostAccess, setHasHostAccess] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isAuthorized =
    mounted &&
    !isLoading &&
    !!user &&
    (user.role === "HOST" ||
      user.role === "ADMIN" ||
      user.roles?.includes("HOST") === true);

  useEffect(() => {
    if (!mounted || isLoading) return;
    if (!isAuthorized) {
      const target = pathname && pathname.startsWith("/host") ? pathname : "/host";
      router.replace(`/login?role=host&next=${encodeURIComponent(target)}`);
    }
  }, [mounted, isLoading, isAuthorized, pathname, router]);

  useEffect(() => {
    if (!isAuthorized) return;
    if (user?.role === "ADMIN") {
      setHasHostAccess(true);
      setCheckingPayment(false);
      return;
    }

    if (user?.roles?.includes("ADMIN")) {
      setHasHostAccess(true);
      setCheckingPayment(false);
      return;
    }

    let cancelled = false;
    setCheckingPayment(true);
    profileApi.getMe().then((me) => {
      if (cancelled) return;
      const hp = (me?.host_profile ?? null) as {
        is_verified?: boolean;
        kyc_documents?: { activationPayment?: { paid?: boolean } } | null;
      } | null;
      const paid = Boolean(hp?.is_verified || hp?.kyc_documents?.activationPayment?.paid);
      setHasHostAccess(paid);
      setCheckingPayment(false);
      if (!paid && pathname !== "/host/verify") {
        router.replace("/for-hosts#pricing");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isAuthorized, user?.role, pathname, router]);

  if (!mounted || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F4F5] text-xs font-semibold text-[#6B6B70]">
        Loading Host Studio...
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F4F5] text-xs font-semibold text-[#6B6B70]">
        Redirecting to Host sign in...
      </div>
    );
  }

  if (checkingPayment && pathname !== "/host/verify") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F4F5] text-xs font-semibold text-[#6B6B70]">
        Verifying Host Studio activation...
      </div>
    );
  }

  if (!hasHostAccess && pathname !== "/host/verify") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F4F5] text-xs font-semibold text-[#6B6B70]">
        Host Activation Payment required — redirecting...
      </div>
    );
  }

  return (
    <div className="gelavu-console flex flex-col md:flex-row min-h-screen md:h-screen md:overflow-hidden bg-[#F4F4F5] text-[#0A0A0A] selection:bg-[#FF5A47]/20 selection:text-[#0A0A0A]">
      <HostSidebar />
      <div className="flex-1 min-w-0 md:h-screen md:overflow-y-auto overflow-x-hidden flex flex-col">
        <div className="flex-1">{children}</div>
        <footer className="mt-10 border-t border-slate-200/80 bg-white/70 px-5 sm:px-8 lg:px-10 py-5 pb-20 sm:pb-6 sm:pr-44 flex flex-wrap items-center justify-between gap-3 text-[11px] font-medium text-slate-500">
          <span>Gelavu Host Studio · Escrow-protected tournament operations</span>
          <div className="flex items-center gap-4">
            <a href="/for-hosts#pricing" className="hover:text-slate-900">
              Plans &amp; Pricing
            </a>
            <a href="/host/verify" className="hover:text-slate-900">
              Activation &amp; KYC
            </a>
            <a href="/terms" className="hover:text-slate-900">
              Terms
            </a>
          </div>
        </footer>
      </div>
    </div>
  );
}
