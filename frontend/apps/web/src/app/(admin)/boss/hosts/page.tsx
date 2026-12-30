"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Ban, Check, ChevronDown, ShieldCheck, X } from "lucide-react";
import { bossApi, type BossHostItem } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { AdminPageShell } from "@/components/layout/DashboardTypography";
import { BossCommandHeader } from "@/features/admin/BossCommandHeader";

export default function AdminHostsPage() {
  const { showToast } = useToast();
  const [hosts, setHosts] = useState<BossHostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadHosts = useCallback(async () => {
    setLoading(true);
    const data = await bossApi.listHosts();
    if (Array.isArray(data)) setHosts(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadHosts();
  }, [loadHosts]);

  const handleUpdateKyc = async (
    h: BossHostItem,
    payload: { kycStatus?: "PENDING" | "VERIFIED" | "REJECTED"; isActive?: boolean },
    msg: string
  ) => {
    setBusyId(h.userId);
    const res = await bossApi.updateHostKyc(h.userId, payload);
    setBusyId(null);
    if (!res?.updated) {
      showToast("Could not update host verification", "error");
      return;
    }
    showToast(msg, "success");
    await loadHosts();
  };

  const verifiedHosts = hosts.filter((h) => h.kycStatus === "VERIFIED").length;
  const pendingHosts = hosts.filter((h) => h.kycStatus === "PENDING").length;

  return (
    <AdminPageShell>
      <BossCommandHeader
        eyebrow="Organizer KYC & Compliance"
        title="Host Verifications"
        subtitle="Audit PAN, GST, bank accounts, Razorpay linked accounts, and grant or revoke host publishing rights."
        icon={<ShieldCheck className="h-5 w-5" />}
        metrics={[
          { label: "Total Hosts", value: hosts.length, flap: true },
          { label: "Pending KYC", value: pendingHosts, flap: true, accent: "coral" },
          { label: "Verified", value: verifiedHosts, flap: true, accent: "mint" },
        ]}
        onRefresh={() => void loadHosts()}
        refreshing={loading}
      />

      <div className="divide-y divide-[#E4E4E7] overflow-hidden rounded-[24px] border-2 border-[#E4E4E7] bg-white">
        {loading ? (
          <div className="p-8 text-center text-xs text-[#6B6B70]">Loading hosts...</div>
        ) : hosts.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#6B6B70]">No host profiles submitted yet.</div>
        ) : (
          hosts.map((h) => {
            const isExpanded = expandedId === h.userId;
            return (
              <div key={h.userId}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4">
                  <button
                    type="button"
                    onClick={() => setExpandedId((prev) => (prev === h.userId ? null : h.userId))}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-[#0A0A0A] text-sm">{h.organizationName}</p>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                          h.kycStatus === "VERIFIED"
                            ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                            : h.kycStatus === "REJECTED"
                            ? "bg-rose-50 border-rose-200 text-rose-700"
                            : "bg-amber-50 border-amber-200 text-amber-700"
                        }`}
                      >
                        {h.kycStatus}
                      </span>
                      {!h.isActive && (
                        <span className="rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                          Suspended
                        </span>
                      )}
                      <ChevronDown
                        className={`h-3.5 w-3.5 text-[#6B6B70] transition-transform ${
                          isExpanded ? "rotate-180 text-[#0A0A0A]" : ""
                        }`}
                      />
                    </div>
                    <p className="mt-1 text-xs text-[#6B6B70]">
                      {h.contactName} · {h.email} · {h.city || "City N/A"} · {h.tournamentsCount}{" "}
                      events ({h.liveTournamentsCount} live)
                    </p>
                  </button>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {h.kycStatus !== "VERIFIED" && (
                      <button
                        type="button"
                        disabled={busyId === h.userId}
                        onClick={() =>
                          void handleUpdateKyc(
                            h,
                            { kycStatus: "VERIFIED" },
                            `${h.organizationName} KYC verified`
                          )
                        }
                        className="inline-flex h-8 items-center gap-1 rounded-full bg-emerald-500 px-3.5 text-xs font-extrabold text-white hover:bg-emerald-600 cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" /> Verify KYC
                      </button>
                    )}
                    {h.kycStatus !== "REJECTED" && (
                      <button
                        type="button"
                        disabled={busyId === h.userId}
                        onClick={() =>
                          void handleUpdateKyc(
                            h,
                            { kycStatus: "REJECTED" },
                            `${h.organizationName} KYC rejected`
                          )
                        }
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" /> Reject
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === h.userId}
                      onClick={() =>
                        void handleUpdateKyc(
                          h,
                          { isActive: !h.isActive },
                          h.isActive ? `${h.organizationName} suspended` : `${h.organizationName} activated`
                        )
                      }
                      className="inline-flex h-8 items-center gap-1 rounded-full border-2 border-[#E4E4E7] bg-[#F4F4F5] px-3 text-xs font-bold text-[#0A0A0A] hover:border-[#0A0A0A] cursor-pointer"
                    >
                      <Ban className="h-3 w-3" /> {h.isActive ? "Suspend" : "Activate"}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="grid grid-cols-2 gap-4 border-t border-[#E4E4E7] bg-[#F4F4F5] px-5 py-4 text-xs sm:grid-cols-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B6B70]">
                        Phone &amp; City
                      </p>
                      <p className="mt-0.5 font-mono font-bold text-[#0A0A0A]">{h.contactPhone}</p>
                      <p className="mt-0.5 text-[#6B6B70]">{h.city || "Not set"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B6B70]">
                        PAN &amp; GSTIN
                      </p>
                      <p className="mt-0.5 font-mono font-bold text-[#0A0A0A]">
                        {h.panNumber || "No PAN"}
                      </p>
                      <p className="mt-0.5 font-mono text-[#6B6B70]">{h.gstin || "No GSTIN"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B6B70]">
                        Bank Details
                      </p>
                      <p className="mt-0.5 font-bold text-[#0A0A0A]">
                        {h.bankBeneficiaryName || "Not provided"}
                      </p>
                      <p className="mt-0.5 font-mono text-[#6B6B70]">{h.bankIfsc || "No IFSC"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B6B70]">
                        Razorpay Route ID
                      </p>
                      <p className="mt-0.5 font-mono font-bold text-[#0A0A0A]">
                        {h.razorpayAccountId || "Not linked"}
                      </p>
                    </div>
                    <div className="col-span-2 sm:col-span-4 pt-2 border-t border-[#E4E4E7] flex flex-wrap gap-4">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B6B70] mb-1.5">
                          PAN Card Photo Proof
                        </p>
                        {h.panDocImage ? (
                          <a href={h.panDocImage} target="_blank" rel="noreferrer" className="inline-block">
                            <img
                              src={h.panDocImage}
                              alt="PAN proof"
                              className="h-24 w-36 rounded-xl object-cover border border-[#D4D4D8] hover:opacity-90"
                            />
                          </a>
                        ) : (
                          <span className="text-[#6B6B70]">Not uploaded</span>
                        )}
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B6B70] mb-1.5">
                          Bank Passbook / Cheque Proof
                        </p>
                        {h.bankDocImage ? (
                          <a href={h.bankDocImage} target="_blank" rel="noreferrer" className="inline-block">
                            <img
                              src={h.bankDocImage}
                              alt="Bank proof"
                              className="h-24 w-36 rounded-xl object-cover border border-[#D4D4D8] hover:opacity-90"
                            />
                          </a>
                        ) : (
                          <span className="text-[#6B6B70]">Not uploaded</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </AdminPageShell>
  );
}
