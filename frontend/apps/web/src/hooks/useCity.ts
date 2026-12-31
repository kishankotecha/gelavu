"use client";

import { useState, useEffect, useSyncExternalStore, useCallback, useMemo } from "react";
import {
  CITIES,
  POPULAR_CITIES,
  getStoredCity,
  getStoredCityMeta,
  setStoredCity,
  CITY_EVENT,
  detectLiveIpLocation,
  detectAccurateLocation,
  CityMeta,
} from "@/lib/location";

const STORAGE_META_KEY = "gelavu:city_meta";

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(CITY_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CITY_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getCitySnapshot() {
  const meta = getStoredCityMeta();
  if (meta?.method === "ip" || meta?.method === "gps" || meta?.method === "manual") return getStoredCity();
  return "";
}

function getServerCitySnapshot() {
  return "";
}

function getMetaSnapshot() {
  if (typeof window === "undefined") return "";
  try {
    return localStorage.getItem(STORAGE_META_KEY) || "";
  } catch {
    return "";
  }
}

function getServerMetaSnapshot() {
  return "";
}

export function useCity() {
  const city = useSyncExternalStore(subscribe, getCitySnapshot, getServerCitySnapshot);
  const rawMeta = useSyncExternalStore(subscribe, getMetaSnapshot, getServerMetaSnapshot);

  const meta = useMemo<CityMeta | null>(() => {
    if (!rawMeta) return null;
    try {
      return JSON.parse(rawMeta);
    } catch {
      return null;
    }
  }, [rawMeta]);

  const [isDetecting, setIsDetecting] = useState(false);
  const [detectionError, setDetectionError] = useState<string | null>(null);

  const detectLocation = useCallback(async (opts?: { silent?: boolean }) => {
    setIsDetecting(true);
    setDetectionError(null);

    if (typeof window === "undefined") {
      setIsDetecting(false);
      return null;
    }

    if (!opts?.silent) {
      const accurate = await detectAccurateLocation();
      if (accurate?.city) {
        setStoredCity(accurate.city, accurate.method, {
          lat: accurate.lat ?? undefined,
          lng: accurate.lng ?? undefined,
        });
        setIsDetecting(false);
        return accurate.city;
      }
    }

    const live = await detectLiveIpLocation();
    if (live?.city) {
      setStoredCity(live.city, "ip", {
        lat: live.lat ?? undefined,
        lng: live.lng ?? undefined,
        state: live.region || undefined,
      });
      setIsDetecting(false);
      return live.city;
    }

    setIsDetecting(false);
    if (!opts?.silent) {
      setDetectionError("Could not read a city from this network IP. Choose a city to browse.");
    }
    return null;
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const existing = getStoredCityMeta();
    const staleIp = !existing || existing.method !== "ip" || Date.now() - existing.timestamp > 10 * 60 * 1000;
    if (staleIp) {
      void detectLocation({ silent: true });
    }
  }, [detectLocation]);

  const selectCity = useCallback(
    (newCity: string, extra?: { lat?: number; lng?: number; state?: string }) => {
      setStoredCity(newCity, "manual", extra);
    },
    []
  );

  return {
    city,
    meta,
    isDetecting,
    detectionError,
    detectLocation,
    selectCity,
    popularCities: POPULAR_CITIES,
    allCities: CITIES,
  };
}
