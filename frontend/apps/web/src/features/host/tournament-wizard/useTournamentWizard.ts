"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useToast } from "@/components/ui/toast";
import { CITIES, liveCities } from "@/config/cities";
import type { VenueSelection } from "@/types/venue";
import type { SportType } from "@/types";
import { SPORT_CATALOG } from "@/config/sports";
import { RULES_PRESETS } from "@/config/rules-presets";
import { createNewTournament, getTournament } from "@/lib/tournamentStore";
import { backendApi, profileApi } from "@/lib/api";
import { EditSnapshot, STANDARD_TIERS } from "./constants";
import { addDaysIso, formatShortRegDate, getTodayIso } from "./SchedulePickers";

export function useTournamentWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const adminReviewId = searchParams.get("adminReview");
  const targetId = adminReviewId || editId;
  const isAdminReview = Boolean(adminReviewId);
  const isEditMode = Boolean(editId);
  const { showToast } = useToast();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const initialSnapshotRef = useRef<EditSnapshot | null>(null);

  const [sport, setSport] = useState<SportType>("BADMINTON");
  const [title, setTitle] = useState("Bengaluru City Badminton Grand Slam 2026");

  const handleSportChange = (nextSport: SportType) => {
    const meta = SPORT_CATALOG[nextSport];
    const prevMeta = SPORT_CATALOG[sport];
    setSport(nextSport);
    if (!title.trim() || title === prevMeta.defaultTitleSample) {
      setTitle(meta.defaultTitleSample);
    }
    setSelectedCategories(meta.defaultCategories);
    setScoringPreset(RULES_PRESETS[nextSport]?.[0]?.name || meta.scoringSummary);
    setMatchShuttlecock(meta.equipmentOptions[0] || "Standard Match Equipment");
    setFixtureFormat(meta.recommendedFormat);
  };
  const [hostName, setHostName] = useState("Apex Badminton Academy");
  const [tier, setTier] = useState("Open / State Level");
  const [customTier, setCustomTier] = useState("");
  const [extraTiers, setExtraTiers] = useState<string[]>([]);
  const [customDivision, setCustomDivision] = useState("");
  const effectiveTier = tier === "Custom" ? customTier.trim() || "Custom" : tier;

  const [isMultiDay, setIsMultiDay] = useState(true);
  const defaultToday = getTodayIso();
  const [startDate, setStartDate] = useState(() => addDaysIso(defaultToday, 7));
  const [endDate, setEndDate] = useState(() => addDaysIso(defaultToday, 8));
  const [registrationDeadline, setRegistrationDeadline] = useState(() =>
    formatShortRegDate(addDaysIso(defaultToday, 5), "11:59 PM")
  );
  const [playerCheckIn, setPlayerCheckIn] = useState("08:30 AM");
  const [firstMatch, setFirstMatch] = useState("09:00 AM");

  const city = CITIES.find((c) => c.id === liveCities()[0].id)!;
  const [venue, setVenue] = useState<VenueSelection | null>(null);
  const [venueCost, setVenueCost] = useState("21600");
  const [courtsBooked, setCourtsBooked] = useState("6");
  const [amenities, setAmenities] = useState(["Parking", "Air-conditioned", "Changing rooms", "First aid"]);

  const [selectedCategories, setSelectedCategories] = useState(["Men's Doubles - BYOP", "Mixed Doubles", "Men's Singles"]);
  const [scoringPreset, setScoringPreset] = useState("Best of 3 to 21 (BWF)");
  const [matchShuttlecock, setMatchShuttlecock] = useState("Feather · Yonex Aerosensa AS-30");

  const [maxTeams, setMaxTeams] = useState("32");
  const [entryFee, setEntryFee] = useState("1400");
  const [prizePool, setPrizePool] = useState("50000");
  const [winnerShare, setWinnerShare] = useState("30000");
  const [runnerUpShare, setRunnerUpShare] = useState("12000");
  const [semiFinalShare, setSemiFinalShare] = useState("8000");

  const [drawEngine, setDrawEngine] = useState<"wheel" | "standard">("wheel");
  const [fixtureFormat, setFixtureFormat] = useState<string>("POOLS_KNOCKOUT");
  const [soloPlayerPairing, setSoloPlayerPairing] = useState(true);
  const [circuitRatingPoints, setCircuitRatingPoints] = useState(true);
  const [commercialMode, setCommercialMode] = useState<"PUBLIC_CIRCUIT" | "PRIVATE_ROOM">("PUBLIC_CIRCUIT");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [disclaimerOpen, setDisclaimerOpen] = useState(false);
  const [planQuota, setPlanQuota] = useState({
    planName: "Starter Pass",
    maxTournaments: 2,
    tournamentsUsed: 0,
    planExpired: false,
  });

  useEffect(() => {
    void profileApi.getMe().then((me) => {
      if (!me) return;
      const hp = me.host_profile as {
        kyc_documents?: {
          activationPayment?: {
            planName?: string;
            maxTournaments?: number;
            tournamentsUsed?: number;
            expiresAt?: string;
          };
        };
      } | undefined;
      const act = hp?.kyc_documents?.activationPayment;
      if (act) {
        const expired = Boolean(act.expiresAt && new Date(act.expiresAt) < new Date());
        setPlanQuota({
          planName: act.planName || "Starter Pass",
          maxTournaments: Number(act.maxTournaments ?? 2),
          tournamentsUsed: Number(act.tournamentsUsed ?? 0),
          planExpired: expired,
        });
      }
    });
  }, []);

  useEffect(() => {
    if (!targetId) return;
    let cancelled = false;
    const loadExisting = async () => {
      const remote = await backendApi.getTournament(targetId);
      const local = getTournament(targetId);
      if (cancelled) return;
      const r = remote as Record<string, unknown> | null;
      const loadedTitle = String(r?.title ?? local.title ?? "");
      const loadedTier = String(r?.series ?? "Open / State Level");
      const loadedStart = String(r?.starts_at ?? local.startDate ?? "2026-12-12").slice(0, 10);
      const loadedEnd = String(r?.ends_at ?? local.endDate ?? loadedStart).slice(0, 10);
      const loadedVenueName = String(r?.venue_name ?? local.venueName ?? "");
      const loadedAddress = String(r?.address ?? local.address ?? "");
      const loadedArea = String(r?.area ?? local.city ?? "Bengaluru");
      const cityObj = r?.city as { name?: string } | undefined;
      const loadedCity = cityObj?.name || local.city || "Bengaluru";
      const loadedLat = Number(r?.latitude ?? 12.9716);
      const loadedLng = Number(r?.longitude ?? 77.5946);
      const loadedPrize = Number(r?.prize_pool ?? local.prizePool ?? 0);
      const breakdown = (r?.prize_breakdown ?? {}) as Record<string, number>;
      const champ = Number(breakdown.champion ?? Math.round(loadedPrize * 0.6));
      const runner = Number(breakdown.runnerUp ?? Math.round(loadedPrize * 0.25));
      const semi = Number(breakdown.semiFinalists ?? Math.max(0, loadedPrize - champ - runner));

      setTitle(loadedTitle);
      if (STANDARD_TIERS.has(loadedTier)) setTier(loadedTier);
      else if (loadedTier) {
        setTier("Custom");
        setCustomTier(loadedTier);
      }
      setStartDate(loadedStart);
      setEndDate(loadedEnd);
      setIsMultiDay(loadedEnd !== loadedStart);
      if (loadedVenueName) {
        setVenue({
          placeId: (r?.google_place_id as string | null) ?? null,
          name: loadedVenueName,
          address: loadedAddress,
          area: loadedArea,
          city: loadedCity,
          lat: loadedLat,
          lng: loadedLng,
          source: "google",
        });
      }
      setPrizePool(String(loadedPrize));
      setWinnerShare(String(champ));
      setRunnerUpShare(String(runner));
      setSemiFinalShare(String(semi));
      initialSnapshotRef.current = {
        title: loadedTitle, tier: loadedTier, startDate: loadedStart, endDate: loadedEnd,
        venueName: loadedVenueName, address: loadedAddress, area: loadedArea,
        lat: loadedLat, lng: loadedLng, prizePool: loadedPrize,
        champion: champ, runnerUp: runner, semiFinalists: semi,
      };
    };
    void loadExisting();
    return () => { cancelled = true; };
  }, [targetId]);

  const totalSlotsNum = parseInt(maxTeams, 10) || 0;
  const entryFeeNum = parseInt(entryFee, 10) || 0;
  const prizePoolNum = parseInt(prizePool, 10) || 0;
  const courtsNum = parseInt(courtsBooked, 10) || 4;
  const projectedGross = totalSlotsNum * entryFeeNum;
  const hostNet = projectedGross - prizePoolNum - (parseInt(venueCost, 10) || 0);

  const toggleCategory = (catId: string) =>
    setSelectedCategories((prev) =>
      prev.includes(catId) ? (prev.length > 1 ? prev.filter((c) => c !== catId) : prev) : [...prev, catId]
    );

  const toggleAmenity = (item: string) =>
    setAmenities((prev) => (prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]));

  const handleAdminApprove = async () => {
    if (!adminReviewId) return;
    setIsSubmitting(true);
    const res = await backendApi.approveTournament(adminReviewId);
    setIsSubmitting(false);
    if (!res?.approved) return showToast("Could not approve tournament.", "error");
    showToast(`"${title.trim()}" approved & live now!`, "success");
    setTimeout(() => router.push("/boss/tournaments"), 400);
  };

  const handleAdminReject = async () => {
    if (!adminReviewId) return;
    setIsSubmitting(true);
    const res = await backendApi.rejectTournament(adminReviewId);
    setIsSubmitting(false);
    if (!res?.rejected) return showToast("Could not reject tournament.", "error");
    showToast(`"${title.trim()}" rejected.`, "info");
    setTimeout(() => router.push("/boss/tournaments"), 400);
  };

  const requestPublish = () => {
    if (!title.trim()) { setStep(1); return showToast("Please enter a tournament title.", "error"); }
    if (!venue) { setStep(2); return showToast("Please select the venue.", "error"); }
    if (selectedCategories.length === 0) { setStep(3); return showToast("Please select at least 1 division.", "error"); }
    if (isEditMode || isAdminReview) {
      void handleSubmit();
      return;
    }
    setDisclaimerOpen(true);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (e && step < 3) return setStep((s) => (s === 1 ? 2 : 3));
    if (!title.trim()) { setStep(1); return showToast("Please enter a tournament title.", "error"); }
    if (!venue) { setStep(2); return showToast("Please select the venue.", "error"); }

    const effectiveEndDate = isMultiDay ? endDate : startDate;
    const champVal = parseInt(winnerShare, 10) || 0;
    const runnerVal = parseInt(runnerUpShare, 10) || 0;
    const semiVal = parseInt(semiFinalShare, 10) || 0;

    if ((isEditMode || isAdminReview) && targetId) {
      const snap = initialSnapshotRef.current;
      const patchPayload: Record<string, unknown> = {};
      if (!snap || title.trim() !== snap.title) patchPayload.title = title.trim();
      if (!snap || effectiveTier !== snap.tier) patchPayload.tier = effectiveTier;
      if (!snap || startDate !== snap.startDate) patchPayload.startDate = startDate;
      if (!snap || effectiveEndDate !== snap.endDate) patchPayload.endDate = effectiveEndDate;
      if (!snap || venue.name !== snap.venueName) patchPayload.venueName = venue.name;
      if (!snap || venue.address !== snap.address) patchPayload.address = venue.address;
      if (!snap || venue.area !== snap.area) patchPayload.area = venue.area;
      if (!snap || venue.lat !== snap.lat) patchPayload.lat = venue.lat;
      if (!snap || venue.lng !== snap.lng) patchPayload.lng = venue.lng;
      if (!snap || prizePoolNum !== snap.prizePool) patchPayload.prizePool = prizePoolNum;
      if (!snap || champVal !== snap.champion || runnerVal !== snap.runnerUp || semiVal !== snap.semiFinalists) {
        patchPayload.prizeBreakdown = { champion: champVal, runnerUp: runnerVal, semiFinalists: semiVal };
      }
      if (Object.keys(patchPayload).length === 0) return showToast("No changes made.", "info");
      setIsSubmitting(true);
      await backendApi.updateTournament(targetId, patchPayload);
      showToast(`Tournament "${title.trim()}" updated!`, "success");
      setTimeout(() => router.push(isAdminReview ? "/boss/tournaments" : "/host/tournaments"), 400);
      return;
    }

    setIsSubmitting(true);
    const payload = {
      title: title.trim(), sport, tier: effectiveTier,
      hostName: hostName.trim() || "Apex Badminton Academy", city: venue.city || city.name,
      venueName: venue.name, address: venue.address, placeId: venue.placeId, area: venue.area,
      lat: venue.lat, lng: venue.lng, locationSource: venue.source, startDate, endDate: effectiveEndDate,
      entryFee: entryFeeNum, prizePool: prizePoolNum,
      prizeBreakdown: { champion: champVal, runnerUp: runnerVal, semiFinalists: semiVal },
      maxEntries: totalSlotsNum, courtsCount: courtsNum, courtType: "BWF Approved Synthetic Mats",
      categories: selectedCategories,
      rulesSummary: `${scoringPreset}. ${matchShuttlecock}. Player Check-in at ${playerCheckIn}.`,
      drawMode: drawEngine, fixtureFormat, partnerDrawEnabled: soloPlayerPairing, scoringFormat: scoringPreset,
      equipment: matchShuttlecock,
      commercialMode,
    };
    const res = await backendApi.createTournamentDetailed(payload);
    setIsSubmitting(false);
    if (!res.ok || !res.data) {
      setDisclaimerOpen(false);
      showToast(res.error || "Could not create tournament.", "error");
      return;
    }
    setDisclaimerOpen(false);
    const newTournament = createNewTournament({ ...payload, id: res.data.id, slug: res.data.slug });
    showToast(
      commercialMode === "PRIVATE_ROOM"
        ? `Private Room "${newTournament.title}" created. Pay the ₹1,499 Room Pass to add players.`
        : `Public Circuit "${newTournament.title}" submitted for admin approval!`,
      "success",
    );
    setTimeout(() => router.push("/host/tournaments"), 500);
  };

  return {
    step, setStep, isAdminReview, isEditMode, city,
    sport, handleSportChange,
    title, setTitle, hostName, setHostName, tier, setTier, customTier, setCustomTier,
    extraTiers, setExtraTiers, customDivision, setCustomDivision, effectiveTier,
    isMultiDay, setIsMultiDay, startDate, setStartDate, endDate, setEndDate,
    registrationDeadline, setRegistrationDeadline, playerCheckIn, setPlayerCheckIn,
    firstMatch, setFirstMatch, venue, setVenue, venueCost, setVenueCost,
    courtsBooked, setCourtsBooked, amenities, toggleAmenity,
    selectedCategories, setSelectedCategories, toggleCategory,
    scoringPreset, setScoringPreset, matchShuttlecock, setMatchShuttlecock,
    maxTeams, setMaxTeams, entryFee, setEntryFee, prizePool, setPrizePool,
    winnerShare, setWinnerShare, runnerUpShare, setRunnerUpShare,
    semiFinalShare, setSemiFinalShare, drawEngine, setDrawEngine,
    fixtureFormat, setFixtureFormat, commercialMode, setCommercialMode,
    soloPlayerPairing, setSoloPlayerPairing, circuitRatingPoints, setCircuitRatingPoints,
    projectedGross, hostNet, isSubmitting,
    disclaimerOpen, setDisclaimerOpen, planQuota, requestPublish,
    handleSaveDraft: () => showToast("Tournament blueprint saved as draft.", "success"),
    handleAdminApprove, handleAdminReject, handleSubmit,
  };
}
