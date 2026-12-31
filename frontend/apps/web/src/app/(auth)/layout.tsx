import React from "react";
import { GelavuFooter } from "@/components/layout/GelavuFooter";
import "@/features/home/gelavuLanding.css";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className="bg-black text-white min-h-screen flex flex-col"
      style={{ fontFamily: '"Google Sans Flex", "Inter", system-ui, sans-serif' }}
    >
      <div className="flex-1 pt-[72px]">{children}</div>
      <GelavuFooter />
    </div>
  );
}
