"use client";

import { useState, useEffect, useCallback } from "react";
import { User, UserRole } from "@/types";
import { getStoredUser, setStoredUser, clearStoredUser } from "@/lib/auth";
import { authApi } from "@/lib/api";

export function mapBackendUser(raw: Record<string, unknown>): User {
  const roles = Array.isArray(raw.roles) ? (raw.roles as UserRole[]) : (["PLAYER"] as UserRole[]);
  const activeMode = raw.activeMode === "HOST" || raw.active_mode === "HOST" ? "HOST" : "PLAY";
  const primaryRole: UserRole = roles.includes("ADMIN")
    ? "ADMIN"
    : activeMode === "HOST" && roles.includes("HOST")
    ? "HOST"
    : roles.includes("UMPIRE")
    ? "UMPIRE"
    : "PLAYER";

  const rawAvatar = raw.avatarUrl ?? raw.avatar_url;

  return {
    id: String(raw.id ?? ""),
    name: String(raw.name ?? "Gelavu User"),
    phone: String(raw.phone ?? ""),
    email: raw.email ? String(raw.email) : undefined,
    avatarUrl: rawAvatar ? String(rawAvatar) : undefined,
    role: primaryRole,
    roles,
    active_mode: activeMode,
  };
}

type AuthListener = (user: User | null) => void;
const listeners = new Set<AuthListener>();

function notifyListeners(nextUser: User | null) {
  listeners.forEach((listener) => listener(nextUser));
}

export function useAuthStore() {
  // Start logged-out so the first client render matches SSR. localStorage is read after mount.
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setUser(getStoredUser());
    setIsLoading(false);

    const handleSync: AuthListener = (nextUser) => setUser(nextUser);
    listeners.add(handleSync);

    const handleStorage = (e: StorageEvent) => {
      if (e.key === "gelavu_auth_user") {
        setUser(getStoredUser());
      }
    };
    window.addEventListener("storage", handleStorage);

    return () => {
      listeners.delete(handleSync);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const login = useCallback((newUser: User, token?: string, refreshToken?: string) => {
    setStoredUser(newUser);
    if (token) localStorage.setItem("gelavu_auth_token", token);
    if (refreshToken) localStorage.setItem("gelavu_refresh_token", refreshToken);
    notifyListeners(newUser);
  }, []);

  const updateUser = useCallback((updates: Partial<User>) => {
    const current = getStoredUser();
    if (!current) return;
    const updated = { ...current, ...updates };
    setStoredUser(updated);
    notifyListeners(updated);
  }, []);

  const logout = useCallback(() => {
    void authApi.logout();
    clearStoredUser();
    localStorage.removeItem("gelavu_auth_token");
    localStorage.removeItem("gelavu_refresh_token");
    notifyListeners(null);
  }, []);

  return { user, isLoading, login, updateUser, logout, isAuthenticated: !!user };
}
