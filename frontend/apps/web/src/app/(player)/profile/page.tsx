"use client";

import React, { useEffect, useMemo, useState } from "react";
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

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      showToast("Geolocation is not supported on this browser", "error");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await fetch(
            `/api/places/reverse?lat=${pos.coords.latitude}&lng=${pos.coords.longitude}`
          );
          const geo = (await res.json()) as { area?: string; city?: string };
          if (geo.area) setArea(geo.area);
          const detectedCity = (geo.city || "").toLowerCase();
          if (detectedCity && cities.length > 0) {
            const matched = cities.find(
              (c) =>
                detectedCity.includes(c.name.toLowerCase()) ||
                c.name.toLowerCase().includes(detectedCity) ||
                (detectedCity.includes("bangalore") && c.name.toLowerCase() === "bengaluru")
            );
            if (matched) setCityId(matched.id);
          }
          showToast("Location detected (city & area updated)", "success");
        } catch {
          showToast("Could not detect city and area", "error");
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        showToast("Please allow location permission to auto-fill city & area", "error");
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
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
      <div className="min-h-[70vh] flex items-center justify-center bg-[#F8F5EF]">
        <div className="flex items-center gap-2.5 text-sm font-bold text-navy/70">
          <Loader2 className="w-5 h-5 animate-spin text-coral" />
          <span>Loading your athlete profile...</span>
        </div>
      </div>
    );
  }

  if (!profile && !user) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#F8F5EF] p-6">
        <div className="max-w-sm w-full rounded-3xl bg-white border border-navy/10 p-7 text-center space-y-3 shadow-sm">
          <UserX className="w-9 h-9 text-coral mx-auto" />
          <h1 className="text-lg font-black text-navy">Sign in to view your profile</h1>
          <p className="text-xs text-navy/60">
            Your ELO rating, skill tier, and tournament history live here.
          </p>
          <button
            type="button"
            onClick={() => router.push("/login")}
            className="rounded-full bg-coral hover:bg-[#f05648] text-white px-6 py-2.5 text-xs font-extrabold cursor-pointer"
          >
            Sign in
          </button>
        </div>
      </div>
    );
  }

  const cityName = cities.find((c) => c.id === cityId)?.name || "Bengaluru";

  return (
    <div className="min-h-screen bg-[#F8F5EF] py-6 sm:py-10">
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
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8E2D8] bg-white px-4 py-3 shadow-2xs">
          <div>
            <p className="text-xs font-black text-slate-900">How is your Gelavu experience?</p>
            <p className="text-[11px] text-slate-500">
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
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-white p-1.5 border border-[#E8E2D8] shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveTab("dna")}
            className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
              activeTab === "dna"
                ? "bg-[#FAF8F4] text-slate-900 shadow-xs border border-[#E8E2D8]"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <Activity className={`w-3.5 h-3.5 ${activeTab === "dna" ? "text-coral" : ""}`} />
            <span>Play DNA</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("details")}
            className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
              activeTab === "details"
                ? "bg-[#FAF8F4] text-slate-900 shadow-xs border border-[#E8E2D8]"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <UserIcon className={`w-3.5 h-3.5 ${activeTab === "details" ? "text-coral" : ""}`} />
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
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-coral hover:bg-[#f05648] disabled:opacity-50 text-white px-6 py-3 text-xs font-extrabold transition-all cursor-pointer shadow-[0_10px_24px_rgba(255,104,91,0.28)]"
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
