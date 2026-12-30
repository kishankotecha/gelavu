"use client";

import React from "react";
import Link from "next/link";
import { GelavuWordmarkSvg } from "@/components/common/GelavuLogo";

export function GelavuFooter() {
  return (
    <footer className="nh-footer">
      <div className="nh-container">
        <div className="nh-footer-row">
          <nav className="nh-footer-links" aria-label="Footer navigation">
            <Link href="/tournaments">Tournaments</Link>
            <Link href="/for-hosts">For Hosts</Link>
            <Link href="/locker-room">Locker Room</Link>
            <Link href="/how-it-works">How It Works</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/refunds">Refunds</Link>
          </nav>

          <div className="nh-footer-copy">
            &copy; {new Date().getFullYear()} Gelavu. All rights reserved.
          </div>
        </div>
      </div>

      <div className="nh-wordmark-wrap" aria-hidden="true">
        <GelavuWordmarkSvg
          letterColor="#eef0f3"
          className="nh-wordmark-svg"
        />
      </div>
    </footer>
  );
}
