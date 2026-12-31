"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, Loader2, Save, User as UserIcon, UserX } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/components/ui/toast";
import { authApi, profileApi } from "@/lib/api";
import { mapBackendUser } from "@/store/auth-store";
import { AvatarPickerModal } from "@/components/common/AvatarPickerModal";
import { ProfileHeaderCard } from "@/features/profile/ProfileHeaderCard";
import { ProfileSkillCard } from "@/features/profile/ProfileSkillCard";
import { ProfileDetailsCard } from "@/features/profile/ProfileDetailsCard";
import { FeedbackTriggerButton } from "@/features/feedback/FeedbackModal";
import { PlayerWalletCard } from "@/features/wallet/PlayerWalletCard";
import type {
  BackendDominantHand,
  BackendPlayingLevel,
  BackendUserProfile,
  CityOption,
} from "@/features/profile/types";
import { detectAccurateLocation } from "@/lib/location";

export default function ProfilePage() {
  const router = useRouter();
  const { user, updateUser, logout } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState<BackendUserProfile | null>(null);
  const [cities, setCities] = useState<CityOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"dna" | "details">("dna");
  const [isSaving, setIsSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [pinCoords, setPinCoords] = useState<{ lat: number; lng: number }>({
    lat: 12.9716,
    lng: 77.5946,
  });
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const stopTimerRef = useRef<number | null>(null);

  const stopGpsWatch = () => {
    if (watchIdRef.current !== null && typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (stopTimerRef.current !== null) {
      window.clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }
  };

  useEffect(() => () => stopGpsWatch(), []);
  const [switchingHost, setSwitchingHost] = useState(false);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [cityId, setCityId] = useState("");
  const [area, setArea] = useState("");
  const [bio, setBio] = useState("");
  const [publicProfile, setPublicProfile] = useState(true);
  const [playingLevel, setPlayingLevel] = useState<BackendPlayingLevel>("BEGINNER");
  const [dominantHand, setDominantHand] = useState<BackendDominantHand>("RIGHT");
  const [playStyle, setPlayStyle] = useState("");
  const [preferredCategories, setPreferredCategories] = useState<string[]>([]);

  const hydrateForm = (data: BackendUserProfile) => {
    setProfile(data);
    setName(data.name || "");
    setEmail(data.email || "");
    setCityId(data.city_id || "");
    setArea(data.player_profile?.area || "");
    setBio(data.player_profile?.bio || "");
    setPublicProfile(data.privacy_settings?.public_profile !== false);
    setPlayingLevel(data.player_profile?.playing_level || "BEGINNER");
    setDominantHand(data.player_profile?.dominant_hand || "RIGHT");
    setPlayStyle(data.player_profile?.play_style || "");
    setPreferredCategories(data.player_profile?.preferred_categories || []);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      const [meRes, citiesRes] = await Promise.all([
        profileApi.getMe(),
        profileApi.listCities(),
      ]);
      if (!active) return;
      if (Array.isArray(citiesRes)) {
        setCities(citiesRes);
      }
      if (meRes) {
        const data = meRes as unknown as BackendUserProfile;
        hydrateForm(data);
        updateUser(mapBackendUser(meRes));
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [updateUser]);

  const isDirty = useMemo(() => {
    if (!profile) return false;
    const p = profile.player_profile;
    return (
      name.trim() !== (profile.name || "") ||
      email.trim().toLowerCase() !== (profile.email || "").toLowerCase() ||
      cityId !== (profile.city_id || "") ||
      area.trim() !== (p?.area || "") ||
      bio.trim() !== (p?.bio || "") ||
      publicProfile !== (profile.privacy_settings?.public_profile !== false) ||
      playingLevel !== (p?.playing_level || "BEGINNER") ||
      dominantHand !== (p?.dominant_hand || "RIGHT") ||
      playStyle.trim() !== (p?.play_style || "") ||
      JSON.stringify(preferredCategories) !== JSON.stringify(p?.preferred_categories || [])
    );
  }, [profile, name, email, cityId, area, bio, publicProfile, playingLevel, dominantHand, playStyle, preferredCategories]);

  const handleAvatarSelect = async (newAvatar: string) => {
    const updated = await profileApi.updateMe({ avatar_url: newAvatar });
    if (!updated) {
      showToast("Could not update avatar", "error");
      return;
    }
    hydrateForm(updated as unknown as BackendUserProfile);
    updateUser(mapBackendUser(updated));
    showToast("Avatar updated!", "success");
  };

  const applyGeoResult = (geo: { area?: string; city?: string; name?: string }) => {
    const detectedCity = (geo.city || "").toLowerCase();
    const candidateArea = (geo.area || "").trim();
    const isCityRepeat =
      candidateArea &&
      (candidateArea.toLowerCase() === detectedCity ||
        candidateArea.toLowerCase() === "bengaluru" ||
        candidateArea.toLowerCase() === "bangalore");
    if (candidateArea && !isCityRepeat) {
      setArea(candidateArea);
    } else if (geo.name && geo.name.toLowerCase() !== detectedCity) {
      setArea(geo.name);
    }
    if (detectedCity && cities.length > 0) {
      const matched = cities.find(
        (c) =>
          detectedCity.includes(c.name.toLowerCase()) ||
          c.name.toLowerCase().includes(detectedCity) ||
          (detectedCity.includes("bangalore") && c.name.toLowerCase() === "bengaluru")
      );
      if (matched) setCityId(matched.id);
    }
  };

  const reverseAndApply = async (lat: number, lng: number, toastOnSuccess = true) => {
    const revRes = await fetch(
      `/api/places/reverse?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`,
      { cache: "no-store" }
    );
    const geo = (await revRes.json()) as { area?: string; city?: string; name?: string };
    applyGeoResult(geo);
    if (toastOnSuccess) {
      showToast(
        geo.area ? `Pinned ${geo.area}${geo.city ? `, ${geo.city}` : ""}` : "Location pinned",
        "success"
      );
    }
  };

  const handlePinChange = async (lat: number, lng: number) => {
    stopGpsWatch();
    setLocating(false);
    setGpsAccuracy(null);
    setPinCoords({ lat, lng });
    try {
      await reverseAndApply(lat, lng, true);
    } catch {
      showToast("Could not resolve area for pinned location", "error");
    }
  };

  const runFallbackDetect = async () => {
    try {
      // 1. Try client-side ipwho.is directly from the user's device network
      try {
        const directRes = await fetch("https://ipwho.is/", {
          cache: "no-store",
          signal: AbortSignal.timeout(4500),
        });
        if (directRes.ok) {
          const d = (await directRes.json()) as {
            success?: boolean;
            city?: string;
            latitude?: number;
            longitude?: number;
          };
          if (d.success !== false && d.city) {
            if (d.latitude != null && d.longitude != null) {
              setPinCoords({ lat: d.latitude, lng: d.longitude });
            }
            applyGeoResult({ city: d.city });
            showToast(
              window.isSecureContext
                ? `Detected ${d.city} from your network`
                : `Detected ${d.city} via network (GPS requires HTTPS on mobile)`,
              "info"
            );
            return;
          }
        }
      } catch {
        // Fall through to server-side IP lookup
      }

      // 2. Try server-side /api/places/ip-location
      try {
        const ipRes = await fetch("/api/places/ip-location", {
          cache: "no-store",
          signal: AbortSignal.timeout(5000),
        });
        if (ipRes.ok) {
          const ipData = (await ipRes.json()) as {
            city?: string;
            area?: string;
            lat?: number | null;
            lng?: number | null;
          };
          if (ipData.city) {
            if (ipData.lat != null && ipData.lng != null) {
              setPinCoords({ lat: ipData.lat, lng: ipData.lng });
            }
            applyGeoResult({ city: ipData.city, area: ipData.area || "" });
            showToast(
              ipData.area
                ? `Detected ${ipData.area}, ${ipData.city}`
                : `Detected ${ipData.city} from your network`,
              "info"
            );
            return;
          }
        }
      } catch {
        // Fall through
      }

      const live = await detectAccurateLocation();
      if (!live?.city && !live?.area) {
        showToast("Could not detect your location", "error");
        return;
      }
      if (live.lat != null && live.lng != null) {
        setPinCoords({ lat: live.lat, lng: live.lng });
      }
      applyGeoResult({ city: live.city, area: live.area, name: live.name });
      showToast(
        live.area ? `Detected ${live.area}, ${live.city}` : `Detected ${live.city}`,
        live.method === "gps" ? "success" : "info"
      );
    } catch {
      showToast("Could not detect your location", "error");
    } finally {
      setLocating(false);
    }
  };

  const handleUseCurrentLocation = () => {
    stopGpsWatch();
    setLocating(true);
    if (
      typeof navigator === "undefined" ||
      !navigator.geolocation ||
      (typeof window !== "undefined" && !window.isSecureContext)
    ) {
      void runFallbackDetect();
      return;
    }

    let bestAcc = Infinity;
    let firstApplied = false;

    const id = navigator.geolocation.watchPosition(
      async (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        if (accuracy <= bestAcc || !firstApplied) {
          bestAcc = accuracy;
          setPinCoords({ lat: latitude, lng: longitude });
          setGpsAccuracy(Math.round(accuracy));
          try {
            await reverseAndApply(latitude, longitude, !firstApplied);
            firstApplied = true;
          } catch {
            // Keep watching for cleaner reading
          }
        }
        if (accuracy <= 40) {
          stopGpsWatch();
          setLocating(false);
        }
      },
      () => {
        stopGpsWatch();
        if (!firstApplied) void runFallbackDetect();
        else setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );

    watchIdRef.current = id;
    stopTimerRef.current = window.setTimeout(() => {
      stopGpsWatch();
      setLocating(false);
    }, 8000);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      showToast("Name must be at least 2 characters", "error");
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      showToast("Please enter a valid email address", "error");
      return;
    }
    setIsSaving(true);
    const [userRes, playerRes] = await Promise.all([
      profileApi.updateMe({
        name: name.trim(),
        email: cleanEmail,
        city_id: cityId || null,
        privacy_settings: { ...(profile?.privacy_settings || {}), public_profile: publicProfile },
      }),
      profileApi.updatePlayerProfile({
        playing_level: playingLevel,
        dominant_hand: dominantHand,
        play_style: playStyle.trim() || null,
        area: area.trim() || null,
        bio: bio.trim() || null,
        preferred_categories: preferredCategories,
      }),
    ]);
    setIsSaving(false);

    const latest = playerRes ?? userRes;
    if (!userRes || !playerRes || !latest) {
      showToast("Failed to save profile", "error");
      return;
    }
    hydrateForm(latest as unknown as BackendUserProfile);
    updateUser(mapBackendUser(latest));
    showToast("Profile saved to your Gelavu account!", "success");
  };

  const handleSwitchToHost = async () => {
    setSwitchingHost(true);
    const res = await authApi.switchMode("HOST");
    setSwitchingHost(false);
    if (res.ok && res.data?.user) {
      updateUser(mapBackendUser(res.data.user));
    }
    router.push("/host");
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#06070a]">
        <div className="flex items-center gap-2.5 text-sm font-bold text-[#c7dad9]">
          <Loader2 className="w-5 h-5 animate-spin text-[#ffc300]" />
          <span>Loading your athlete profile...</span>
        </div>
      </div>
    );
  }

  if (!profile && !user) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#06070a] p-6">
        <div className="max-w-sm w-full rounded-3xl bg-[#0d1016] border border-white/15 p-7 text-center space-y-4 shadow-[0_24px_70px_rgba(0,0,0,0.6)]">
          <UserX className="w-10 h-10 text-[#ffc300] mx-auto" />
          <h1 className="text-xl font-bold text-white">Sign in to view your profile</h1>
          <p className="text-sm text-[#b4bac3]">
            Your ELO rating, skill tier, and tournament history live here.
          </p>
          <button
            type="button"
            onClick={() => router.push("/login")}
            className="rounded-full bg-gradient-to-r from-[#ffc300] to-[#ff9f00] hover:brightness-110 text-[#06070a] px-7 py-3 text-sm font-bold cursor-pointer"
          >
            Sign in
          </button>
        </div>
      </div>
    );
  }

  const cityName = cities.find((c) => c.id === cityId)?.name || "Bengaluru";

  return (
    <div className="min-h-screen bg-[#06070a] text-[#eef0f3] py-6 sm:py-10">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">
        {profile && (
          <ProfileHeaderCard
            profile={profile}
            cityName={cityName}
            onEditAvatar={() => setAvatarModalOpen(true)}
            onSwitchToHost={handleSwitchToHost}
            onLogout={() => {
              logout();
              router.push("/");
            }}
            switchingHost={switchingHost}
          />
        )}

        {/* Gelavu Instant Wallet */}
        <PlayerWalletCard />

        {/* Product Feedback Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#0d1016] px-5 py-4">
          <div>
            <p className="text-sm font-bold text-white">How is your Gelavu experience?</p>
            <p className="text-xs text-[#b4bac3] mt-0.5">
              Share court, matchmaking, or payment feedback directly with the Gelavu team.
            </p>
          </div>
          <FeedbackTriggerButton
            roleSource="PLAYER"
            scope="PLATFORM"
            buttonLabel="Share Product Feedback"
          />
        </div>

        {/* Sleek Segmented Tab Switcher */}
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#0f1320] p-1.5 border border-white/12">
          <button
            type="button"
            onClick={() => setActiveTab("dna")}
            className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl text-sm font-bold transition-all cursor-pointer ${
              activeTab === "dna"
                ? "bg-gradient-to-r from-[#ffc300] to-[#ff9f00] text-[#06070a] shadow-[0_6px_20px_rgba(255,180,0,0.25)]"
                : "text-[#c7dad9] hover:text-white"
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Play DNA</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("details")}
            className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl text-sm font-bold transition-all cursor-pointer ${
              activeTab === "details"
                ? "bg-gradient-to-r from-[#ffc300] to-[#ff9f00] text-[#06070a] shadow-[0_6px_20px_rgba(255,180,0,0.25)]"
                : "text-[#c7dad9] hover:text-white"
            }`}
          >
            <UserIcon className="w-4 h-4" />
            <span>Details &amp; City</span>
          </button>
        </div>

        {activeTab === "dna" ? (
          <div className="space-y-4">
            <ProfileSkillCard
              playingLevel={playingLevel}
              onChangeLevel={setPlayingLevel}
              dominantHand={dominantHand}
              onChangeHand={setDominantHand}
              playStyle={playStyle}
              onChangePlayStyle={setPlayStyle}
              preferredCategories={preferredCategories}
              onToggleCategory={(cat) =>
                setPreferredCategories((prev) =>
                  prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
                )
              }
              hostSkillAvg={profile?.player_profile?.host_skill_avg}
              hostSkillCount={profile?.player_profile?.host_skill_count}
              partnerSkillAvg={profile?.player_profile?.partner_skill_avg}
              partnerSkillCount={profile?.player_profile?.partner_skill_count}
            />
            {isDirty && (
              <button
                type="button"
                disabled={isSaving}
                onClick={(e) => void handleSave(e)}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ffc300] to-[#ff9f00] hover:brightness-110 disabled:opacity-50 text-[#06070a] px-6 py-3 text-sm font-bold transition-all cursor-pointer shadow-[0_10px_28px_rgba(255,180,0,0.28)]"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? "Saving..." : "Save Play DNA"}</span>
              </button>
            )}
          </div>
        ) : (
          <ProfileDetailsCard
            name={name}
            onChangeName={setName}
            email={email}
            onChangeEmail={setEmail}
            cityId={cityId}
            onChangeCityId={setCityId}
            cities={cities}
            area={area}
            onChangeArea={setArea}
            bio={bio}
            onChangeBio={setBio}
            publicProfile={publicProfile}
            onChangePublicProfile={setPublicProfile}
            locating={locating}
            pinCoords={pinCoords}
            gpsAccuracy={gpsAccuracy}
            onPinChange={(lat, lng) => void handlePinChange(lat, lng)}
            onUseCurrentLocation={handleUseCurrentLocation}
            isDirty={isDirty}
            isSaving={isSaving}
            onSave={handleSave}
          />
        )}
      </div>

      <AvatarPickerModal
        isOpen={avatarModalOpen}
        onClose={() => setAvatarModalOpen(false)}
        currentAvatar={profile?.avatar_url || "sticker:smash-beast"}
        onSelectAvatar={handleAvatarSelect}
        userName={name || "Player"}
      />
    </div>
  );
}
