"use client";

import { usePathname } from "next/navigation";
import { GelavuNavbar } from "@/components/layout/GelavuNavbar";

/* Dedicated consoles hide this navbar */
const HIDDEN = [/^\/host(\/|$)/, /^\/boss(\/|$)/, /^\/umpire(\/|$)/, /^\/tournaments\/[^/]+$/];

export function Navbar() {
  const pathname = usePathname();
  if (HIDDEN.some((r) => r.test(pathname))) return null;
  return <GelavuNavbar />;
}
