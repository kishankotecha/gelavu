"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Check, ChevronRight, ShieldCheck } from "lucide-react";
import { useTournamentWizard } from "@/features/host/tournament-wizard/useTournamentWizard";
import { StepDetails } from "@/features/host/tournament-wizard/StepDetails";
import { StepVenue } from "@/features/host/tournament-wizard/StepVenue";
import { StepPrizeDivisions } from "@/features/host/tournament-wizard/StepPrizeDivisions";
import { WizardLiveSummary } from "@/features/host/tournament-wizard/WizardLiveSummary";
import { TopDisclaimerModal } from "@/features/host/tournament-wizard/TopDisclaimerModal";

function TournamentWizardContent() {
  const w = useTournamentWizard();
  const steps = [
    { id: 1 as const, label: "Details", sub: "Title & dates", done: Boolean(w.title.trim() && w.startDate) },
    { id: 2 as const, label: "Venue", sub: "Arena & courts", done: Boolean(w.venue) },
    { id: 3 as const, label: "Cash Prize", sub: "Fees & divisions", done: w.selectedCategories.length > 0 && Number(w.prizePool) > 0 },
  ];

  return (
    <div className="min-h-screen bg-[#F6F8F5] text-navy pb-24">
      <header className="border-b border-navy/10 bg-white sticky top-0 z-30">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <Link
              href={w.isAdminReview ? "/boss/tournaments" : "/host/tournaments"}
              className="w-8 h-8 rounded-full border border-navy/15 bg-white hover:bg-cream flex items-center justify-center text-navy transition-colors shadow-2xs shrink-0 cursor-pointer"
              title="Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <div className="hidden sm:flex items-center gap-1 text-[11px] text-slate-500 font-medium">
                <span>{w.isAdminReview ? "Admin panel" : "Host studio"}</span>
                <ChevronRight className="w-3 h-3 text-slate-400" />
                <span>{w.isAdminReview ? "Inspect & approve" : w.isEditMode ? "Edit" : "New"}</span>
              </div>
              <h1 className="text-sm sm:text-xl font-black text-navy tracking-tight leading-tight whitespace-nowrap truncate">
                {w.isAdminReview ? "Review tournament" : w.isEditMode ? "Edit tournament" : "Create tournament"}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden lg:flex items-center gap-1.5 text-xs font-semibold text-navy bg-cream border border-navy/15 px-3 py-1.5 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5 text-coral" />
              <span>Payments held until your event ends</span>
            </div>
            {w.isAdminReview ? (
              <>
                <button
                  type="button"
                  onClick={w.handleAdminReject}
                  disabled={w.isSubmitting}
                  className="px-3 sm:px-4 py-1.5 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[11px] sm:text-xs font-bold text-rose-700 cursor-pointer disabled:opacity-50"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={w.handleAdminApprove}
                  disabled={w.isSubmitting}
                  className="px-3.5 sm:px-5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] sm:text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer disabled:opacity-50"
                >
                  <span>Approve &amp; Go Live</span>
                  <Check className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={w.handleSaveDraft}
                  className="px-2.5 sm:px-4 py-1.5 rounded-full border border-navy/15 bg-white hover:bg-cream text-[11px] sm:text-xs font-bold text-navy shadow-2xs cursor-pointer"
                >
                  Save draft
                </button>
                <button
                  type="button"
                  onClick={() => w.requestPublish()}
                  disabled={w.isSubmitting}
                  className="px-3.5 sm:px-5 py-1.5 rounded-full bg-coral hover:brightness-105 text-navy text-[11px] sm:text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer disabled:opacity-50"
                >
                  <span>{w.isEditMode ? "Save changes" : "Publish"}</span>
                  <Check className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="w-full px-5 sm:px-8 lg:px-10 py-6">
        <div className="w-full flex flex-col lg:flex-row items-stretch lg:items-start gap-6">
          <div className="w-full flex-1 min-w-0 space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200/90 p-2 sm:p-2.5 shadow-2xs">
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                {steps.map((s) => {
                  const active = w.step === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => w.setStep(s.id)}
                      className={`flex items-center gap-2 sm:gap-2.5 rounded-xl px-2.5 sm:px-3.5 py-2 text-left transition-all cursor-pointer ${
                        active ? "bg-navy text-white shadow-sm" : "bg-slate-50/70 hover:bg-slate-100 text-slate-700"
                      }`}
                    >
                      <span
                        className={`grid h-6 w-6 shrink-0 place-items-center rounded-lg text-[11px] font-black ${
                          active ? "bg-coral text-navy" : s.done ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {s.done && !active ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : s.id}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold leading-tight">{s.label}</p>
                        <p className={`hidden sm:block truncate text-[10px] ${active ? "text-white/70" : "text-slate-400"}`}>
                          {s.sub}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={w.handleSubmit} className="space-y-5">
              {w.step === 1 && (
                <StepDetails
                  {...w}
                  setCommercialMode={w.isEditMode || w.isAdminReview ? undefined : w.setCommercialMode}
                />
              )}
              {w.step === 2 && <StepVenue {...w} />}
              {w.step === 3 && <StepPrizeDivisions {...w} />}

              <div className="pt-1 flex items-center justify-between gap-4">
                {w.step === 1 ? (
                  <Link
                    href="/host"
                    className="px-5 py-2.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-2xs"
                  >
                    Cancel
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => w.setStep((s) => (s === 3 ? 2 : 1))}
                    className="px-5 py-2.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 shadow-2xs cursor-pointer"
                  >
                    ← Back to {w.step === 2 ? "Details" : "Venue"}
                  </button>
                )}
                <div className="flex items-center gap-2.5">
                  {w.step < 3 && (
                    <button
                      type="button"
                      onClick={() => w.setStep((s) => (s === 1 ? 2 : 3))}
                      className="px-5 py-2.5 rounded-full bg-navy hover:bg-slate-800 text-white text-xs font-bold shadow-sm cursor-pointer"
                    >
                      Next: {w.step === 1 ? "Venue & Courts" : "Cash Prize & Divisions"} →
                    </button>
                  )}
                  {(w.isEditMode || w.isAdminReview || w.step === 3) && (
                    <button
                      type="button"
                      onClick={() => (w.isAdminReview ? w.handleAdminApprove() : w.requestPublish())}
                      disabled={w.isSubmitting}
                      className={`px-6 py-2.5 rounded-full text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer disabled:opacity-50 ${
                        w.isAdminReview ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "bg-coral hover:brightness-105 text-navy"
                      }`}
                    >
                      <span>{w.isAdminReview ? "Approve & Go Live" : w.isEditMode ? "Save changes" : "Create & publish"}</span>
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </form>
          </div>

          <WizardLiveSummary
            {...w}
            onPrimaryAction={() => (w.isAdminReview ? w.handleAdminApprove() : w.requestPublish())}
          />
        </div>
      </main>

      <TopDisclaimerModal
        open={w.disclaimerOpen}
        onClose={() => w.setDisclaimerOpen(false)}
        onConfirm={() => void w.handleSubmit()}
        submitting={w.isSubmitting}
        title={w.title}
        startDate={w.startDate}
        endDate={w.isMultiDay ? w.endDate : w.startDate}
        planName={w.planQuota.planName}
        maxTournaments={w.planQuota.maxTournaments}
        tournamentsUsed={w.planQuota.tournamentsUsed}
        planExpired={w.planQuota.planExpired}
      />
    </div>
  );
}

export default function CreateTournamentPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F6F8F5]" />}>
      <TournamentWizardContent />
    </Suspense>
  );
}
