"use client";

import React, { useCallback, useEffect, useState } from "react";
import { BadgePercent, Pause, Play, ShieldAlert } from "lucide-react";
import {
  bossApi,
  type BossPricingCases,
  type BossPricingException,
  type BossPricingOffer,
  type BossPricingSettings,
  type BossPricingTournament,
  type PlayerPriceQuote,
} from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { AdminPageShell } from "@/components/layout/DashboardTypography";
import { BossCommandHeader } from "@/features/admin/BossCommandHeader";

type Tab = "DEFAULTS" | "TOURNAMENTS" | "OFFERS" | "PLAYERS" | "CASES";

function formatInr(value: number) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

function formatWhen(value?: string | null) {
  if (!value) return "Open";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Open";
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const STATUS_TONE: Record<string, string> = {
  LIVE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  PAUSED: "bg-amber-50 text-amber-800 border-amber-200",
  EXPIRED: "bg-slate-100 text-slate-600 border-slate-200",
  DRAFT: "bg-sky-50 text-sky-700 border-sky-200",
};

export default function BossPricingPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<Tab>("DEFAULTS");
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<BossPricingSettings | null>(null);
  const [tournaments, setTournaments] = useState<BossPricingTournament[]>([]);
  const [offers, setOffers] = useState<BossPricingOffer[]>([]);
  const [exceptions, setExceptions] = useState<BossPricingException[]>([]);
  const [cases, setCases] = useState<BossPricingCases | null>(null);
  const [preview, setPreview] = useState<PlayerPriceQuote | null>(null);
  const [busy, setBusy] = useState(false);

  const [offerForm, setOfferForm] = useState({
    name: "",
    badge_label: "",
    scope: "PLATFORM" as "PLATFORM" | "TOURNAMENT",
    tournament_id: "",
    product: "HOST_STUDIO" as BossPricingOffer["product"],
    discount_type: "FLAT",
    discount_value: 200,
    starts_at: "",
    ends_at: "",
    status: "LIVE" as BossPricingOffer["status"],
    internal_note: "",
  });

  const [exceptionForm, setExceptionForm] = useState({
    tournament_id: "",
    player_email: "",
    exception_type: "WAIVE_PLATFORM_FEE" as BossPricingException["exception_type"],
    amount: 0,
    reason: "",
    expires_at: "",
  });

  const [previewSlug, setPreviewSlug] = useState("");
  const [previewEmail, setPreviewEmail] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const [settingsRes, tournamentsRes, offersRes, exceptionsRes, casesRes] = await Promise.all([
      bossApi.getPricingSettings(),
      bossApi.listPricingTournaments(),
      bossApi.listPricingOffers(),
      bossApi.listPricingExceptions(),
      bossApi.getPricingCases(),
    ]);
    if (settingsRes.ok && settingsRes.data) setSettings(settingsRes.data);
    if (tournamentsRes.ok && Array.isArray(tournamentsRes.data)) setTournaments(tournamentsRes.data);
    if (offersRes.ok && Array.isArray(offersRes.data)) setOffers(offersRes.data);
    if (exceptionsRes.ok && Array.isArray(exceptionsRes.data)) setExceptions(exceptionsRes.data);
    if (casesRes.ok && casesRes.data) setCases(casesRes.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const saveSettings = async () => {
    if (!settings) return;
    setBusy(true);
    const res = await bossApi.updatePricingSettings(settings);
    setBusy(false);
    if (!res.ok || !res.data) {
      showToast(res.error || "Could not save pricing defaults", "error");
      return;
    }
    setSettings(res.data);
    showToast("Platform pricing defaults saved. Hosts cannot change these fees.", "success");
  };

  const saveTournament = async (row: BossPricingTournament) => {
    setBusy(true);
    const res = await bossApi.updatePricingTournament(row.id, {
      playerFeeOverride: row.player_fee_override,
      categories: row.categories.map((category) => ({
        id: category.id,
        entryFee: Number(category.entry_fee),
      })),
    });
    setBusy(false);
    if (!res.ok || !res.data) {
      showToast(res.error || "Could not update tournament pricing", "error");
      return;
    }
    setTournaments((prev) => prev.map((item) => (item.id === row.id ? res.data! : item)));
    showToast("Tournament pricing updated. New checkouts use this immediately.", "success");
  };

  const createOffer = async () => {
    if (!offerForm.name.trim() || !offerForm.badge_label.trim() || !offerForm.starts_at || !offerForm.ends_at) {
      showToast("Offer name, badge, start and end are required.", "error");
      return;
    }
    setBusy(true);
    const res = await bossApi.createPricingOffer({
      ...offerForm,
      tournament_id: offerForm.scope === "PLATFORM" ? null : offerForm.tournament_id,
      starts_at: new Date(offerForm.starts_at).toISOString(),
      ends_at: new Date(offerForm.ends_at).toISOString(),
    });
    setBusy(false);
    if (!res.ok || !res.data) {
      showToast(res.error || "Could not create offer", "error");
      return;
    }
    showToast("Offer saved. Live offers show a badge and period to players.", "success");
    await load();
  };

  const setOfferStatus = async (offer: BossPricingOffer, status: BossPricingOffer["status"]) => {
    const res = await bossApi.updatePricingOffer(offer.id, { status });
    if (!res.ok) {
      showToast(res.error || "Could not update offer", "error");
      return;
    }
    showToast(status === "PAUSED" ? "Offer paused. Badge drops on the next quote." : "Offer updated.", "success");
    await load();
  };

  const createException = async () => {
    if (!exceptionForm.tournament_id || !exceptionForm.player_email.trim() || !exceptionForm.reason.trim()) {
      showToast("Tournament, player email, and internal reason are required.", "error");
      return;
    }
    setBusy(true);
    const res = await bossApi.createPricingException({
      ...exceptionForm,
      expires_at: exceptionForm.expires_at ? new Date(exceptionForm.expires_at).toISOString() : null,
    });
    setBusy(false);
    if (!res.ok || !res.data) {
      showToast(res.error || "Could not save player exception", "error");
      return;
    }
    showToast("Internal player price saved. Public pages stay unchanged.", "success");
    await load();
  };

  const runPreview = async () => {
    const row = tournaments.find((item) => item.slug === previewSlug) || tournaments[0];
    if (!row) return;
    const res = await bossApi.previewPricingQuote({
      slug: row.slug,
      email: previewEmail.trim() || undefined,
    });
    if (!res.ok || !res.data) {
      showToast(res.error || "Could not preview quote", "error");
      return;
    }
    setPreview(res.data);
  };

  return (
    <AdminPageShell>
      <BossCommandHeader
        eyebrow="Boss only"
        title="Pricing & Offers"
        subtitle="Player convenience fees stay full. Public offers discount only Gelavu host plans. Internal player deals remain Boss-only."
        icon={<BadgePercent className="h-5 w-5 text-[#FF5A47]" />}
        onRefresh={() => void load()}
        refreshing={loading}
        metrics={[
          { label: "Live offers", value: offers.filter((offer) => offer.status === "LIVE").length, flap: true },
          { label: "Internal deals", value: exceptions.filter((row) => row.is_active).length, flap: true },
          { label: "Overlaps", value: cases?.incidents.overlappingTournaments.length ?? 0, flap: true, accent: "coral" },
        ]}
      />

      <div className="mt-5 flex flex-wrap gap-2">
        {(
          [
            ["DEFAULTS", "Platform defaults"],
            ["TOURNAMENTS", "Per tournament"],
            ["OFFERS", "Offers & badges"],
            ["PLAYERS", "Per person"],
            ["CASES", "Worst-case desk"],
          ] as Array<[Tab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-black transition ${
              tab === id ? "bg-[#0A0A0A] text-white" : "border border-[#E4E4E7] bg-white text-[#0A0A0A]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "DEFAULTS" && settings && (
        <section className="mt-5 rounded-2xl border border-[#E4E4E7] bg-white p-5 space-y-4">
          <p className="text-sm text-[#6B6B70]">
            Players pay the host entry fee plus a Gelavu convenience fee. Public offers never cut that convenience fee. Bands apply unless a tournament override exists.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {(
              [
                ["band1_max_entry", "Band 1 max entry"],
                ["band1_fee", "Band 1 fee"],
                ["band2_max_entry", "Band 2 max entry"],
                ["band2_fee", "Band 2 fee"],
                ["band3_fee", "Band 3 fee"],
                ["host_studio_fee", "Host Studio"],
                ["private_room_pass", "Private Room Pass"],
                ["featured_listing", "Featured listing"],
              ] as Array<[keyof BossPricingSettings, string]>
            ).map(([key, label]) => (
              <label key={key} className="text-xs font-bold text-[#6B6B70]">
                {label}
                <input
                  type="number"
                  min={0}
                  value={Number(settings[key] ?? 0)}
                  onChange={(event) =>
                    setSettings({ ...settings, [key]: Number(event.target.value) })
                  }
                  className="mt-1 w-full rounded-xl border border-[#E4E4E7] px-3 py-2 text-sm font-bold text-[#0A0A0A]"
                />
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void saveSettings()}
            disabled={busy}
            className="rounded-full bg-[#FF5A47] px-4 py-2 text-xs font-black text-white disabled:opacity-50"
          >
            Save platform defaults
          </button>
        </section>
      )}

      {tab === "TOURNAMENTS" && (
        <section className="mt-5 space-y-3">
          {tournaments.map((row) => (
            <div key={row.id} className="rounded-2xl border border-[#E4E4E7] bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-black text-[#0A0A0A]">{row.title}</p>
                  <p className="text-xs text-[#6B6B70]">
                    {row.commercial_mode} · default fee {formatInr(row.default_platform_fee)}
                  </p>
                </div>
                <label className="text-xs font-bold text-[#6B6B70]">
                  Player fee override
                  <input
                    type="number"
                    min={0}
                    placeholder="Use bands"
                    value={row.player_fee_override ?? ""}
                    onChange={(event) =>
                      setTournaments((prev) =>
                        prev.map((item) =>
                          item.id === row.id
                            ? {
                                ...item,
                                player_fee_override:
                                  event.target.value === "" ? null : Number(event.target.value),
                              }
                            : item
                        )
                      )
                    }
                    className="mt-1 w-36 rounded-xl border border-[#E4E4E7] px-3 py-2 text-sm font-bold"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {row.categories.map((category) => (
                  <label key={category.id} className="text-xs font-bold text-[#6B6B70]">
                    {category.name} entry
                    <input
                      type="number"
                      min={0}
                      value={category.entry_fee}
                      onChange={(event) =>
                        setTournaments((prev) =>
                          prev.map((item) =>
                            item.id === row.id
                              ? {
                                  ...item,
                                  categories: item.categories.map((cat) =>
                                    cat.id === category.id
                                      ? { ...cat, entry_fee: Number(event.target.value) }
                                      : cat
                                  ),
                                }
                              : item
                          )
                        )
                      }
                      className="mt-1 w-full rounded-xl border border-[#E4E4E7] px-3 py-2 text-sm font-bold"
                    />
                  </label>
                ))}
              </div>
              <button
                type="button"
                onClick={() => void saveTournament(row)}
                className="rounded-full border border-[#0A0A0A] px-3 py-1.5 text-xs font-black"
              >
                Save tournament pricing
              </button>
            </div>
          ))}
        </section>
      )}

      {tab === "OFFERS" && (
        <section className="mt-5 space-y-4">
          <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              placeholder="Offer name"
              value={offerForm.name}
              onChange={(event) => setOfferForm({ ...offerForm, name: event.target.value })}
              className="rounded-xl border border-[#E4E4E7] px-3 py-2 text-sm"
            />
            <input
              placeholder="Badge label e.g. HOST STUDIO ₹200 OFF"
              value={offerForm.badge_label}
              onChange={(event) => setOfferForm({ ...offerForm, badge_label: event.target.value })}
              className="rounded-xl border border-[#E4E4E7] px-3 py-2 text-sm"
            />
            <select
              value={offerForm.scope}
              onChange={(event) =>
                setOfferForm({ ...offerForm, scope: event.target.value as "PLATFORM" | "TOURNAMENT" })
              }
              className="rounded-xl border border-[#E4E4E7] px-3 py-2 text-sm"
            >
              <option value="PLATFORM">Whole platform</option>
              <option value="TOURNAMENT">This tournament</option>
            </select>
            <select
              value={offerForm.product}
              onChange={(event) =>
                setOfferForm({ ...offerForm, product: event.target.value as BossPricingOffer["product"] })
              }
              className="rounded-xl border border-[#E4E4E7] px-3 py-2 text-sm"
            >
              <option value="HOST_STUDIO">Host Studio ₹ plan</option>
              <option value="PRIVATE_ROOM_PASS">Private Room Pass</option>
              <option value="FEATURED_LISTING">Featured listing</option>
              <option value="ALL_GELAVU_PLANS">All Gelavu host plans</option>
            </select>
            <select
              value={offerForm.tournament_id}
              onChange={(event) => setOfferForm({ ...offerForm, tournament_id: event.target.value })}
              className="rounded-xl border border-[#E4E4E7] px-3 py-2 text-sm"
            >
              <option value="">Select tournament</option>
              {tournaments.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.title}
                </option>
              ))}
            </select>
            <select
              value={offerForm.discount_type}
              onChange={(event) => setOfferForm({ ...offerForm, discount_type: event.target.value })}
              className="rounded-xl border border-[#E4E4E7] px-3 py-2 text-sm"
            >
              <option value="FLAT">Flat ₹ off Gelavu plan</option>
              <option value="PERCENT">Percent off Gelavu plan</option>
            </select>
            <input
              type="number"
              min={0}
              value={offerForm.discount_value}
              onChange={(event) => setOfferForm({ ...offerForm, discount_value: Number(event.target.value) })}
              className="rounded-xl border border-[#E4E4E7] px-3 py-2 text-sm"
            />
            <input
              type="datetime-local"
              value={offerForm.starts_at}
              onChange={(event) => setOfferForm({ ...offerForm, starts_at: event.target.value })}
              className="rounded-xl border border-[#E4E4E7] px-3 py-2 text-sm"
            />
            <input
              type="datetime-local"
              value={offerForm.ends_at}
              onChange={(event) => setOfferForm({ ...offerForm, ends_at: event.target.value })}
              className="rounded-xl border border-[#E4E4E7] px-3 py-2 text-sm"
            />
            <textarea
              placeholder="Internal note"
              value={offerForm.internal_note}
              onChange={(event) => setOfferForm({ ...offerForm, internal_note: event.target.value })}
              className="sm:col-span-2 rounded-xl border border-[#E4E4E7] px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => void createOffer()}
              disabled={busy}
              className="rounded-full bg-[#0A0A0A] px-4 py-2 text-xs font-black text-white"
            >
              Run offer
            </button>
          </div>

          {offers.map((offer) => (
            <div key={offer.id} className="rounded-2xl border border-[#E4E4E7] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#FF5A47] px-2.5 py-0.5 text-[10px] font-black uppercase text-white">
                    {offer.badge_label}
                  </span>
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-black ${STATUS_TONE[offer.status]}`}>
                    {offer.status}
                  </span>
                </div>
                <p className="mt-1 text-sm font-black">{offer.name}</p>
                <p className="text-xs text-[#6B6B70]">
                  Offer period {formatWhen(offer.starts_at)} → {formatWhen(offer.ends_at)} · {offer.product} · {offer.discount_type} {offer.discount_value}
                </p>
              </div>
              <div className="flex gap-2">
                {offer.status === "LIVE" ? (
                  <button
                    type="button"
                    onClick={() => void setOfferStatus(offer, "PAUSED")}
                    className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-black"
                  >
                    <Pause className="h-3 w-3" /> Pause
                  </button>
                ) : offer.status !== "EXPIRED" ? (
                  <button
                    type="button"
                    onClick={() => void setOfferStatus(offer, "LIVE")}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-black text-white"
                  >
                    <Play className="h-3 w-3" /> Go live
                  </button>
                ) : (
                  <span className="text-xs font-bold text-[#6B6B70]">Expired automatically</span>
                )}
              </div>
            </div>
          ))}
        </section>
      )}

      {tab === "PLAYERS" && (
        <section className="mt-5 space-y-4">
          <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={exceptionForm.tournament_id}
              onChange={(event) => setExceptionForm({ ...exceptionForm, tournament_id: event.target.value })}
              className="rounded-xl border border-[#E4E4E7] px-3 py-2 text-sm"
            >
              <option value="">Tournament</option>
              {tournaments.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.title}
                </option>
              ))}
            </select>
            <input
              placeholder="Player email"
              value={exceptionForm.player_email}
              onChange={(event) => setExceptionForm({ ...exceptionForm, player_email: event.target.value })}
              className="rounded-xl border border-[#E4E4E7] px-3 py-2 text-sm"
            />
            <select
              value={exceptionForm.exception_type}
              onChange={(event) =>
                setExceptionForm({
                  ...exceptionForm,
                  exception_type: event.target.value as BossPricingException["exception_type"],
                })
              }
              className="rounded-xl border border-[#E4E4E7] px-3 py-2 text-sm"
            >
              <option value="WAIVE_PLATFORM_FEE">Waive platform fee</option>
              <option value="COMP">Complimentary entry</option>
              <option value="CUSTOM_TOTAL">Custom total</option>
              <option value="PERCENT_OFF">Percent off</option>
            </select>
            <input
              type="number"
              min={0}
              value={exceptionForm.amount}
              onChange={(event) => setExceptionForm({ ...exceptionForm, amount: Number(event.target.value) })}
              className="rounded-xl border border-[#E4E4E7] px-3 py-2 text-sm"
            />
            <input
              type="datetime-local"
              value={exceptionForm.expires_at}
              onChange={(event) => setExceptionForm({ ...exceptionForm, expires_at: event.target.value })}
              className="rounded-xl border border-[#E4E4E7] px-3 py-2 text-sm"
            />
            <textarea
              placeholder="Internal reason — never shown to players"
              value={exceptionForm.reason}
              onChange={(event) => setExceptionForm({ ...exceptionForm, reason: event.target.value })}
              className="sm:col-span-2 rounded-xl border border-[#E4E4E7] px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => void createException()}
              className="rounded-full bg-[#0A0A0A] px-4 py-2 text-xs font-black text-white"
            >
              Save internal deal
            </button>
          </div>
          {exceptions.map((row) => (
            <div key={row.id} className="rounded-2xl border border-[#E4E4E7] bg-white p-4">
              <p className="text-sm font-black">{row.player_email || row.player_user_id}</p>
              <p className="text-xs text-[#6B6B70]">
                {row.exception_type} · {formatInr(row.amount)} · {row.is_active ? "Active" : "Off"}
              </p>
              <p className="text-xs mt-1">{row.reason}</p>
              {row.is_active && (
                <button
                  type="button"
                  onClick={() =>
                    void bossApi.updatePricingException(row.id, { is_active: false }).then(() => load())
                  }
                  className="mt-2 text-xs font-black text-rose-600"
                >
                  Deactivate
                </button>
              )}
            </div>
          ))}

          <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5 space-y-3">
            <p className="text-sm font-black">Preview a player quote</p>
            <div className="flex flex-wrap gap-2">
              <select
                value={previewSlug}
                onChange={(event) => setPreviewSlug(event.target.value)}
                className="rounded-xl border border-[#E4E4E7] px-3 py-2 text-sm"
              >
                <option value="">Tournament</option>
                {tournaments.map((row) => (
                  <option key={row.slug} value={row.slug}>
                    {row.title}
                  </option>
                ))}
              </select>
              <input
                placeholder="Player email for internal deal"
                value={previewEmail}
                onChange={(event) => setPreviewEmail(event.target.value)}
                className="rounded-xl border border-[#E4E4E7] px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => void runPreview()}
                className="rounded-full border px-3 py-2 text-xs font-black"
              >
                Preview
              </button>
            </div>
            {preview && (
              <p className="text-sm">
                Entry {formatInr(preview.entryFee)} + fee {formatInr(preview.platformFee)} = {formatInr(preview.total)}
                {preview.offer ? ` · ${preview.offer.badgeLabel}` : ""}
                {preview.exceptionApplied ? " · internal deal applied" : ""}
                {preview.lockedPaidAmount != null ? ` · paid lock ${formatInr(preview.lockedPaidAmount)}` : ""}
              </p>
            )}
          </div>
        </section>
      )}

      {tab === "CASES" && cases && (
        <section className="mt-5 space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              ["Expired offers", cases.incidents.expiredOffers],
              ["Paused offers", cases.incidents.pausedOffers],
              ["Overlaps", cases.incidents.overlappingTournaments.length],
              ["Internal deals", cases.incidents.activeExceptions],
              ["Private rooms", cases.incidents.privateRooms],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-2xl border border-[#E4E4E7] bg-white p-4">
                <p className="text-[11px] font-bold uppercase text-[#6B6B70]">{label}</p>
                <p className="text-2xl font-black">{value}</p>
              </div>
            ))}
          </div>
          {cases.incidents.overlappingTournaments.map((row) => (
            <div key={row.tournamentId} className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-bold text-amber-900">
              {row.title} has {row.liveCount} live offers. Checkout uses the lowest player total.
            </div>
          ))}
          <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-[#FF5A47]" />
              <p className="text-sm font-black">Case handling playbook</p>
            </div>
            {cases.playbook.map((row) => (
              <div key={row.case} className="border-t border-[#F4F4F5] pt-3">
                <p className="text-sm font-black">{row.case}</p>
                <p className="text-xs text-[#6B6B70] mt-1">{row.handling}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </AdminPageShell>
  );
}
