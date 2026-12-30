"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { GelavuFooter } from "@/components/layout/GelavuFooter";
import { PublicAmbientParticles } from "@/components/layout/PublicAmbientParticles";
import { PageRevealTransition } from "@/components/layout/PageRevealTransition";
import "@/features/home/gelavuLanding.css";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isHome = pathname === "/";

  return (
    <div
      className={
        isHome
          ? "nh-public-home bg-[#06070a] text-[#eef0f3] min-h-screen"
          : "nh-public-shell relative bg-[#06070a] text-[#eef0f3] min-h-screen"
      }
    >
      {!isHome && <PublicAmbientParticles pathname={pathname} />}
      <div className={isHome ? "" : "relative z-[2]"}>
        {isHome ? children : <PageRevealTransition pathname={pathname}>{children}</PageRevealTransition>}
      </div>
      <GelavuFooter />
    </div>
  );
}
