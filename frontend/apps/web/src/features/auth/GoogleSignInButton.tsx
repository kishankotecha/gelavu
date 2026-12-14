"use client";

import React, { useEffect, useState } from "react";
import { authApi, type AuthApiResponse } from "@/lib/api";
import { useToast } from "@/components/ui/toast";

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (cfg: {
            client_id: string;
            scope: string;
            prompt?: string;
            callback: (resp: { access_token?: string; error?: string }) => void;
          }) => { requestAccessToken: () => void };
        };
      };
    };
  }
}

const GSI_SRC = "https://accounts.google.com/gsi/client";

function ensureGsiScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  const existing = document.querySelector<HTMLScriptElement>(`script[src="${GSI_SRC}"]`);
  if (existing) {
    return new Promise((resolve) => {
      existing.addEventListener("load", () => resolve(), { once: true });
      setTimeout(resolve, 600);
    });
  }
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = GSI_SRC;
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Failed to load Google Sign-In"));
    document.head.appendChild(s);
  });
}

export function GoogleSignInButton({
  mode,
  disabled,
  onSuccess,
}: {
  mode: "PLAY" | "HOST";
  disabled?: boolean;
  onSuccess: (res: AuthApiResponse) => void;
}) {
  const { showToast } = useToast();
  const [busy, setBusy] = useState(false);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (clientId) {
      ensureGsiScript().catch(() => {});
    }
  }, [clientId]);

  const handleClick = async () => {
    if (!clientId) {
      showToast(
        "Google Sign-In needs NEXT_PUBLIC_GOOGLE_CLIENT_ID in .env.local.",
        "error"
      );
      return;
    }

    setBusy(true);
    try {
      await ensureGsiScript();
      const oauth2 = window.google?.accounts?.oauth2;
      if (!oauth2) {
        setBusy(false);
        showToast("Google Sign-In could not initialize. Please try again.", "error");
        return;
      }

      const tokenClient = oauth2.initTokenClient({
        client_id: clientId,
        scope: "openid email profile",
        prompt: "select_account",
        callback: async ({ access_token, error }) => {
          if (error || !access_token) {
            setBusy(false);
            if (error !== "popup_closed_by_user") {
              showToast("Google sign-in was cancelled or blocked.", "error");
            }
            return;
          }
          const res = await authApi.googleLogin({ accessToken: access_token, mode });
          setBusy(false);
          if (!res.ok || !res.data) {
            showToast(res.error || "Google sign-in failed.", "error");
            return;
          }
          onSuccess(res.data);
        },
      });
      tokenClient.requestAccessToken();
    } catch {
      setBusy(false);
      showToast("Could not connect to Google Sign-In.", "error");
    }
  };

  return (
    <button
      type="button"
      disabled={disabled || busy}
      onClick={handleClick}
      className="w-full h-11 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 active:scale-[0.99] text-slate-800 text-xs font-bold transition-all flex items-center justify-center gap-2.5 shadow-2xs cursor-pointer disabled:opacity-50"
    >
      <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
        <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
      </svg>
      <span>{busy ? "Connecting to Google..." : "Continue with Google"}</span>
    </button>
  );
}
