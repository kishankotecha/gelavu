"use client";

import React, { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global Error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen bg-[#14212D] text-white flex items-center justify-center p-6">
        <div className="flex flex-col items-center justify-center text-center max-w-md">
          <div className="rounded-full bg-[#FF685B]/10 p-4 text-[#FF685B] mb-4 border border-[#FF685B]/30">
            <AlertTriangle className="h-10 w-10" />
          </div>
          <h2 className="text-2xl font-black text-white">Application encountered an error</h2>
          <p className="mt-2 text-sm text-[#F4EDE0]/70">
            A critical error occurred while loading the application.
          </p>
          <div className="mt-6 flex gap-3">
            <Button onClick={() => reset()} variant="primary">
              Try Again
            </Button>
          </div>
        </div>
      </body>
    </html>
  );
}
