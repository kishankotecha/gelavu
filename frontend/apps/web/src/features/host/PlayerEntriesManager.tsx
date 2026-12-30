"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  UserPlus,
  FileSpreadsheet,
  Camera,
  Calendar,
  Search,
  SlidersHorizontal,
  Check,
  CheckCircle2,
  Clock,
  User,
  Zap,
  Trash2,
  Upload,
  Download,
  Copy,
  FileText,
} from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import { saveTournamentEntries } from "@/lib/tournamentStore";
import { backendApi, pricingApi } from "@/lib/api";
import { getRealtimeSocket } from "@/lib/realtime";
import { EntriesFilterPopover } from "@/features/host/EntriesFilterPopover";
import { PlayoSkillBadge } from "@/components/common/PlayoSkillBadge";
import { HostPlayerRatingBoard } from "@/features/ratings/HostPlayerRatingBoard";
import {
  DashboardEyebrow,
  DashboardTitle,
  DashboardLead,
  DashboardSectionTitle,
} from "@/components/layout/DashboardTypography";

export type PlayoSkillLevel = "Beginner" | "Amateur" | "Intermediate" | "Advanced" | "Professional";

export interface TournamentEntry {
  id: string;
  name: string;
  phone: string;
  email?: string;
  category: string;
  partnerName?: string;
  playerId?: string;
  partnerId?: string;
  skillLevel?: PlayoSkillLevel;
  hostSkillAvg?: number | null;
  hostSkillCount?: number;
  partnerSkillLevel?: PlayoSkillLevel;
  partnerHostSkillAvg?: number | null;
  partnerHostSkillCount?: number;
  partnerGenuineSkillScore?: number | null;
  partnerGenuineSkillSource?: string;
  genuineSkillScore?: number | null;
  genuineSkillSource?: string;
  badges?: string[];
  status: "CONFIRMED" | "PENDING_PAYMENT" | "WAITLIST";
  fee: string;
  method: "Online UPI" | "Razorpay" | "Cash (Manual)" | "Excel Bulk Import" | "AI OCR Scan";
  sourceBadge: "PUBLIC" | "HOST_MANUAL" | "EXCEL_IMPORT" | "AI_OCR";
}

interface Props {
  tournamentId: string;
  tournamentTitle?: string;
}

export function PlayerEntriesManager({
  tournamentId,
  tournamentTitle = "Bengaluru Morning Doubles Clash",
}: Props) {
  const { showToast } = useToast();

  // Entrants list loaded live from backend API
  const [entries, setEntries] = useState<TournamentEntry[]>([]);
  const [commercialMode, setCommercialMode] = useState<"PUBLIC_CIRCUIT" | "PRIVATE_ROOM">("PUBLIC_CIRCUIT");
  const [roomPassPaid, setRoomPassPaid] = useState(false);
  const [payingRoomPass, setPayingRoomPass] = useState(false);
  const [roomPassPrice, setRoomPassPrice] = useState(1499);
  const [roomPassOffer, setRoomPassOffer] = useState<string | null>(null);
  const canHostAdd = commercialMode === "PRIVATE_ROOM" && roomPassPaid;
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [slotCategories, setSlotCategories] = useState<
    Array<{
      categoryId: string;
      categoryName: string;
      categoryType: string;
      slotUnit: "TEAM" | "PLAYER";
      maxSlots: number;
      filledSlots: number;
      remainingSlots: number;
      waitlistCount: number;
      playersCount: number;
    }>
  >([]);
  const [slotRequests, setSlotRequests] = useState<
    Array<{
      id: string;
      categoryId: string;
      categoryName: string;
      slotUnit: "TEAM" | "PLAYER";
      currentMaxSlots: number;
      requestedMaxSlots: number;
      reason: string;
      status: "PENDING" | "APPROVED" | "REJECTED";
    }>
  >([]);
  const [slotModalCat, setSlotModalCat] = useState<{
    categoryId: string;
    categoryName: string;
    slotUnit: "TEAM" | "PLAYER";
    maxSlots: number;
  } | null>(null);
  const [requestedMaxInput, setRequestedMaxInput] = useState("");
  const [slotReasonInput, setSlotReasonInput] = useState("");
  const [submittingSlotReq, setSubmittingSlotReq] = useState(false);

  const loadSlots = useCallback(async () => {
    const res = await backendApi.getTournamentSlots(tournamentId);
    if (res) {
      setSlotCategories(res.categories || []);
      setSlotRequests(res.slotRequests || []);
    }
  }, [tournamentId]);

  useEffect(() => {
    void loadSlots();
  }, [loadSlots]);

  useEffect(() => {
    let cancelled = false;
    backendApi.getTournament(tournamentId).then((remote) => {
      if (cancelled || !remote) return;
      const mode = remote.commercial_mode === "PRIVATE_ROOM" ? "PRIVATE_ROOM" : "PUBLIC_CIRCUIT";
      setCommercialMode(mode);
      setRoomPassPaid(Boolean(remote.room_pass_paid));
    });
    return () => {
      cancelled = true;
    };
  }, [tournamentId]);

  useEffect(() => {
    void pricingApi.hostQuote({ product: "PRIVATE_ROOM_PASS", tournamentId }).then((quote) => {
      if (!quote) return;
      setRoomPassPrice(quote.payable);
      setRoomPassOffer(quote.offer?.badgeLabel ?? null);
    });
  }, [tournamentId]);

  useEffect(() => {
    let cancelled = false;
    const syncRemote = async () => {
      const remote = await backendApi.listTournamentEntries(tournamentId);
      if (!cancelled && Array.isArray(remote)) {
        const mapped = remote as unknown as TournamentEntry[];
        setEntries(mapped);
        saveTournamentEntries(tournamentId, mapped);
      }
    };
    void syncRemote();

    const handleStorageSync = () => {
      void syncRemote();
    };
    window.addEventListener("gelavu_entries_updated", handleStorageSync);
    const socket = getRealtimeSocket("HOST");
    const onNotif = (n: { type?: string; tournamentId?: string }) => {
      if (n.type === "PARTNER_DUO_LOCKED" && (!n.tournamentId || n.tournamentId === tournamentId)) {
        void syncRemote();
      }
    };
    socket.on("notification", onNotif);
    return () => {
      cancelled = true;
      window.removeEventListener("gelavu_entries_updated", handleStorageSync);
      socket.off("notification", onNotif);
    };
  }, [tournamentId]);

  const updateEntries = (updater: (prev: TournamentEntry[]) => TournamentEntry[]) => {
    setEntries((prev) => {
      const next = updater(prev);
      saveTournamentEntries(tournamentId, next);
      return next;
    });
  };

  // Search & Filtering State
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategoryTab, setActiveCategoryTab] = useState<"ALL" | "DOUBLES" | "SINGLES">("ALL");
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "CONFIRMED" | "PENDING" | "WAITLISTED">("ALL");
  const [skillFilter, setSkillFilter] = useState<"ALL" | PlayoSkillLevel>("ALL");
  const [sourceFilter, setSourceFilter] = useState<"ALL" | "PUBLIC" | "HOST">("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Modals state
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);
  const [isAiOcrModalOpen, setIsAiOcrModalOpen] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [copiedHeaders, setCopiedHeaders] = useState(false);

  // Manual Form State
  const [manualName, setManualName] = useState("");
  const [manualPhone, setManualPhone] = useState("");
  const [manualCategory, setManualCategory] = useState("Men's Doubles");
  const [manualPartner, setManualPartner] = useState("");
  const [manualSkillLevel, setManualSkillLevel] = useState<PlayoSkillLevel>("Intermediate");

  // Excel Upload State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [parsedExcelRows, setParsedExcelRows] = useState<Array<{
    name: string;
    phone: string;
    category: string;
    partnerName: string;
    partnerPhone?: string;
    skillLevel: PlayoSkillLevel;
    paymentStatus?: string;
  }>>([]);
  const [excelFileName, setExcelFileName] = useState("");

  // AI OCR State
  const [, setOcrImagePreview] = useState<string | null>(null);
  const [isOcrScanning, setIsOcrScanning] = useState(false);
  const [ocrScanStep, setOcrScanStep] = useState("");
  const [ocrResults, setOcrResults] = useState<Array<{
    id: string;
    name: string;
    phone: string;
    category: string;
    partnerName: string;
    paymentStatus: string;
    confidence: number;
  }>>([]);
  const [ocrRawText, setOcrRawText] = useState("");
  const [showRawOcrText, setShowRawOcrText] = useState(false);

  // Filtered entries
  const filteredEntries = entries.filter((e) => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      e.name.toLowerCase().includes(term) ||
      (e.partnerName && e.partnerName.toLowerCase().includes(term)) ||
      e.phone.includes(term);

    const matchesCategory =
      activeCategoryTab === "ALL"
        ? true
        : activeCategoryTab === "DOUBLES"
        ? e.category.toLowerCase().includes("doubles")
        : e.category.toLowerCase().includes("singles");

    const matchesStatus = statusFilter === "ALL" ? true : e.status === statusFilter;
    const matchesSkill = skillFilter === "ALL" ? true : e.skillLevel === skillFilter;
    const matchesSource =
      sourceFilter === "ALL"
        ? true
        : sourceFilter === "PUBLIC"
        ? e.sourceBadge === "PUBLIC"
        : e.sourceBadge !== "PUBLIC";

    return matchesSearch && matchesCategory && matchesStatus && matchesSkill && matchesSource;
  });

  const activeFilterCount =
    (statusFilter !== "ALL" ? 1 : 0) +
    (skillFilter !== "ALL" ? 1 : 0) +
    (sourceFilter !== "ALL" ? 1 : 0);

  const totalPages = Math.ceil(filteredEntries.length / itemsPerPage) || 1;
  const paginatedEntries = filteredEntries.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Summary Metrics
  const totalEntries = entries.length;
  const totalPublic = entries.filter((e) => e.sourceBadge === "PUBLIC").length;
  const totalHostImported = entries.filter((e) => e.sourceBadge !== "PUBLIC").length;
  const totalCollections = entries
    .filter((e) => e.status === "CONFIRMED")
    .reduce((sum, e) => sum + (parseInt(String(e.fee).replace(/[^\d]/g, ""), 10) || 0), 0);

  // Reset to original seeded entries
  const handleResetToDefaultRoster = () => {
    setIsResetConfirmOpen(true);
  };

  const handleConfirmResetRoster = async () => {
    await backendApi.resetTournamentEntries(tournamentId);
    localStorage.removeItem(`gelavu_tournament_entries_v4_${tournamentId}`);
    setEntries([]);
    setIsResetConfirmOpen(false);
    showToast("Roster cleared.", "info", "All entries removed from database");
  };

  // Manual Add Form Submission
  const handlePayRoomPass = async () => {
    setPayingRoomPass(true);
    try {
      const { openRazorpayCheckout } = await import("@/lib/razorpay");
      const { walletApi } = await import("@/lib/api");
      await openRazorpayCheckout({
        amount: Math.round(roomPassPrice * 100),
        currency: "INR",
        name: "Gelavu Private Room",
        description: "Private Room Pass",
        handler: async (response) => {
          const verified = await walletApi.verifyRazorpay({
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_signature: response.razorpay_signature,
          });
          if (!verified.ok || !verified.data?.verified) {
            setPayingRoomPass(false);
            showToast(verified.error || "Room Pass payment verification failed.", "error");
            return;
          }
          const res = await backendApi.payRoomPass(tournamentId, {
            paymentMethod: "UPI",
            razorpayPaymentId: response.razorpay_payment_id,
            razorpayOrderId: response.razorpay_order_id,
            razorpaySignature: response.razorpay_signature,
          });
          setPayingRoomPass(false);
          if (!res.ok || !res.data?.room_pass_paid) {
            showToast(res.error || "Payment succeeded, but the Room Pass could not be unlocked.", "error");
            return;
          }
          setRoomPassPaid(true);
          showToast("Private Room Pass unlocked. You can add players now.", "success");
        },
        modal: {
          ondismiss: () => {
            setPayingRoomPass(false);
            showToast("Payment cancelled. No money was deducted.", "info");
          },
        },
      });
    } catch (err) {
      setPayingRoomPass(false);
      showToast(err instanceof Error ? err.message : "Could not open Razorpay.", "error");
    }
  };

  const handleAddManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canHostAdd) {
      showToast(
        commercialMode === "PRIVATE_ROOM"
          ? "Pay the ₹1,499 Room Pass before adding players."
          : "Public Circuit players must register and pay online.",
        "error",
      );
      return;
    }
    if (!manualName.trim()) return;

    const payload = {
      name: manualName.trim(),
      phone: manualPhone.trim() || "+91 98000 00000",
      category: manualCategory,
      partnerName: manualPartner.trim() || undefined,
      skillLevel: manualSkillLevel,
      status: "CONFIRMED" as const,
      feeAmount: manualCategory.toLowerCase().includes("singles") ? 699 : 1200,
      method: "Cash (Manual)",
      sourceBadge: "HOST_MANUAL" as const,
    };

    const saved = await backendApi.addTournamentEntry(tournamentId, payload);
    if (!saved.ok || !saved.data) {
      showToast(saved.error || "Could not add this player.", "error");
      return;
    }
    const newEntry = saved.data as unknown as TournamentEntry;

    updateEntries((prev) => [newEntry, ...prev]);
    setManualName("");
    setManualPhone("");
    setManualPartner("");
    setManualSkillLevel("Intermediate");
    setIsManualModalOpen(false);
    showToast(`Added ${newEntry.name} to tournament roster!`, "success");
  };

  // Handle delete single entrant
  const handleDeleteEntry = async (id: string) => {
    if (!id.startsWith("e-") && !id.startsWith("p-")) {
      await backendApi.deleteTournamentEntry(tournamentId, id);
    }
    updateEntries((prev) => prev.filter((e) => e.id !== id));
    showToast("Entrant removed from roster.", "info");
  };

  // Download Genuine Excel (.xlsx) Template
  const handleDownloadXlsxTemplate = async () => {
    try {
      const XLSX = await import("xlsx");
      const wsData = [
        ["Player_Name", "Phone", "Category", "Partner_Name", "Payment_Status"],
        ["Aditya Joshi", "+91 98765 43210", "Men's Doubles", "Tarun Verma", "PAID"],
        ["Manish Rao", "+91 98123 45678", "Men's Doubles", "Gaurav Sen", "PAID"],
        ["Sanjay Hegde", "+91 98450 12345", "Random Wheel Doubles", "", "CASH"],
        ["Praveen Kumar", "+91 98334 45566", "Men's Singles", "", "PAID"],
        ["Sneha Kulkarni", "+91 97400 11223", "Women's Singles", "", "PAID"],
        ["Kiran Shah", "+91 99000 88776", "Mixed Doubles", "Pooja Hegde", "PENDING"],
      ];
      const ws = XLSX.utils.aoa_to_sheet(wsData);
      ws["!cols"] = [{ wch: 20 }, { wch: 18 }, { wch: 22 }, { wch: 20 }, { wch: 16 }];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Entries");
      XLSX.writeFile(wb, "gelavu_tournament_entries_template.xlsx");
      showToast("Downloaded .XLSX Excel template!", "success");
    } catch {
      handleDownloadTemplate();
    }
  };

  // Standard CSV Downloader
  const handleDownloadTemplate = () => {
    const csvContent =
      "Player_Name,Phone,Category,Partner_Name,Payment_Status\n" +
      "Aditya Joshi,+91 98765 43210,Men's Doubles,Tarun Verma,PAID\n" +
      "Manish Rao,+91 98123 45678,Men's Doubles,Gaurav Sen,PAID\n" +
      "Sanjay Hegde,+91 98450 12345,Random Wheel Doubles,,CASH\n" +
      "Praveen Kumar,+91 98334 45566,Men's Singles,,PAID\n";

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "gelavu_tournament_entries_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Downloaded .CSV template!", "success");
  };

  // Copy standard header row
  const handleCopyHeaderRow = () => {
    navigator.clipboard?.writeText("Player_Name,Phone,Category,Partner_Name,Payment_Status");
    setCopiedHeaders(true);
    showToast("Header row copied to clipboard!", "success");
    setTimeout(() => setCopiedHeaders(false), 2500);
  };

  // Excel / CSV File Upload Parser
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setExcelFileName(file.name);

    try {
      const buffer = await file.arrayBuffer();
      const XLSX = await import("xlsx");
      const workbook = XLSX.read(buffer, { type: "array" });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        showToast("Workbook contains no sheets.", "error");
        return;
      }

      const worksheet = workbook.Sheets[firstSheetName];
      const rawMatrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
        header: 1,
        defval: "",
        blankrows: false,
      });

      const matrix = rawMatrix.filter(
        (row) =>
          Array.isArray(row) &&
          row.some((c) => c !== null && c !== undefined && String(c).trim().length > 0)
      );

      if (matrix.length === 0) {
        showToast("No data rows found.", "error");
        return;
      }

      const firstRow = (matrix[0] as unknown[]).map((c) => String(c ?? "").trim().toLowerCase());
      const hasHeader = firstRow.some((c) => c.includes("name") || c.includes("player") || c.includes("phone"));

      let nameIdx = 0;
      let phoneIdx = 1;
      let catIdx = 2;
      let partnerIdx = 3;
      let payIdx = 4;

      if (hasHeader) {
        firstRow.forEach((h, idx) => {
          if (h.includes("partner")) partnerIdx = idx;
          else if (h.includes("name") || h.includes("player")) nameIdx = idx;
          else if (h.includes("phone") || h.includes("mobile")) phoneIdx = idx;
          else if (h.includes("cat") || h.includes("event")) catIdx = idx;
          else if (h.includes("pay") || h.includes("status")) payIdx = idx;
        });
      }

      const rows: Array<{
        name: string;
        phone: string;
        category: string;
        partnerName: string;
        partnerPhone?: string;
        skillLevel: PlayoSkillLevel;
        paymentStatus?: string;
      }> = [];

      const start = hasHeader ? 1 : 0;
      for (let i = start; i < matrix.length; i++) {
        const row = matrix[i];
        if (!row || !Array.isArray(row)) continue;
        const name = String(row[nameIdx] ?? "").trim();
        if (!name) continue;

        const phone = String(row[phoneIdx] ?? "").trim() || "+91 98000 00000";
        const category = String(row[catIdx] ?? "").trim() || "Men's Doubles";
        const partnerName = String(row[partnerIdx] ?? "").trim();
        const pay = String(row[payIdx] ?? "").trim();

        rows.push({
          name,
          phone,
          category,
          partnerName,
          skillLevel: "Intermediate",
          paymentStatus: pay.toUpperCase().includes("CASH")
            ? "CASH"
            : pay.toUpperCase().includes("PEND")
            ? "PENDING"
            : "PAID",
        });
      }

      if (rows.length === 0) {
        showToast("No valid player rows found.", "error");
        return;
      }

      setParsedExcelRows(rows);
      showToast(`Parsed ${rows.length} valid entrants! Click 'Commit to Roster' to import.`, "success");
    } catch (err) {
      console.error(err);
      showToast("Error parsing file. Ensure standard column headers.", "error");
    }
  };

  const handleConfirmExcelImport = async () => {
    if (!canHostAdd) {
      showToast("Host-added imports are available only on a paid Private Room.", "error");
      return;
    }
    const bulkPayload = parsedExcelRows.map((r) => ({
      name: r.name,
      phone: r.phone,
      category: r.category,
      partnerName: r.partnerName || undefined,
      partnerPhone: r.partnerPhone,
      skillLevel: r.skillLevel,
      status: "CONFIRMED" as const,
      method: "Excel Bulk Import",
      sourceBadge: "EXCEL_IMPORT" as const,
    }));

    const remoteSaved = await backendApi.bulkAddTournamentEntries(tournamentId, bulkPayload);
    if (!remoteSaved.ok || !Array.isArray(remoteSaved.data) || remoteSaved.data.length === 0) {
      showToast(remoteSaved.error || "Could not import Excel entries.", "error");
      return;
    }
    const newItems = remoteSaved.data as unknown as TournamentEntry[];

    updateEntries((prev) => [...newItems, ...prev]);
    setParsedExcelRows([]);
    setExcelFileName("");
    setIsExcelModalOpen(false);
    showToast(`Successfully added ${newItems.length} players to the roster!`, "success");
  };

  // AI OCR Scanning Simulation
  const runOcrScanningSimulation = useCallback((previewUrl: string) => {
    setOcrImagePreview(previewUrl);
    setIsOcrScanning(true);
    setOcrScanStep("Scanning document zones and detecting handwriting...");

    setTimeout(() => {
      setOcrScanStep("Extracting player names, phone numbers, and doubles pairs...");
    }, 700);

    setTimeout(() => {
      setIsOcrScanning(false);
      setOcrScanStep("Scan Completed");
      setOcrRawText(
        "Tournament Registration Paper Sheet:\n" +
        "1. Rohan Kumar (+91 98451 98765) + Deepak Nayak - Men's Doubles - Paid UPI\n" +
        "2. Aman Varma (+91 97312 45678) + Yash Kulkarni - Men's Doubles - Paid UPI\n" +
        "3. Praveen Rao (+91 98220 33445) + Harish S - Men's Doubles - Pending\n" +
        "4. Aditya Joshi (+91 99001 22334) - Men's Singles - Paid UPI\n" +
        "5. Gaurav Sen (+91 97400 55667) - Men's Singles - Waitlisted"
      );
      setOcrResults([
        { id: "ocr-1", name: "Rohan Kumar", phone: "+91 98451 98765", category: "Men's Doubles", partnerName: "Deepak Nayak", paymentStatus: "PAID", confidence: 99 },
        { id: "ocr-2", name: "Aman Varma", phone: "+91 97312 45678", category: "Men's Doubles", partnerName: "Yash Kulkarni", paymentStatus: "PAID", confidence: 97 },
        { id: "ocr-3", name: "Praveen Rao", phone: "+91 98220 33445", category: "Men's Doubles", partnerName: "Harish S", paymentStatus: "PENDING", confidence: 95 },
        { id: "ocr-4", name: "Aditya Joshi", phone: "+91 99001 22334", category: "Men's Singles", partnerName: "", paymentStatus: "PAID", confidence: 98 },
        { id: "ocr-5", name: "Gaurav Sen", phone: "+91 97400 55667", category: "Men's Singles", partnerName: "", paymentStatus: "WAITLIST", confidence: 94 },
      ]);
      showToast("Vision AI scan complete! Review extracted entries.", "success");
    }, 1500);
  }, [showToast]);

  const handleConfirmAiOcrImport = async () => {
    if (!canHostAdd) {
      showToast("Host-added imports are available only on a paid Private Room.", "error");
      return;
    }
    const bulkPayload = ocrResults.map((r) => ({
      name: r.name,
      phone: r.phone,
      category: r.category,
      partnerName: r.partnerName || undefined,
      skillLevel: "Intermediate",
      status: (r.paymentStatus === "WAITLIST"
        ? "WAITLIST"
        : r.paymentStatus === "PENDING"
        ? "PENDING_PAYMENT"
        : "CONFIRMED") as "CONFIRMED" | "PENDING_PAYMENT" | "WAITLIST",
      feeAmount: r.category.includes("Singles") ? 699 : 1200,
      method: "AI OCR Scan",
      sourceBadge: "AI_OCR" as const,
    }));

    const remoteSaved = await backendApi.bulkAddTournamentEntries(tournamentId, bulkPayload);
    if (!remoteSaved.ok || !Array.isArray(remoteSaved.data) || remoteSaved.data.length === 0) {
      showToast(remoteSaved.error || "Could not import scanned entries.", "error");
      return;
    }
    const newItems = remoteSaved.data as unknown as TournamentEntry[];

    updateEntries((prev) => [...newItems, ...prev]);
    setOcrResults([]);
    setOcrImagePreview(null);
    setIsAiOcrModalOpen(false);
    showToast(`Imported ${newItems.length} players from AI scan!`, "success");
  };

  return (
    <div className="min-h-screen bg-[#F6F8F5] text-[#14212D] pb-24">
      {/* ============================================================ */}
      {/* 1. TOP STICKY HEADER & BREADCRUMB (Fluid Width & Mobile-Ready) */}
      {/* ============================================================ */}
      <header className="border-b border-[#E2E6DD] bg-white/95 backdrop-blur-xs sticky top-0 z-30">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <Link
              href="/host"
              className="w-8 h-8 rounded-full border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-700 transition-colors shadow-2xs shrink-0 cursor-pointer"
              title="Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <div className="hidden sm:flex items-center gap-1 text-[11px] text-slate-400 font-medium truncate">
                <span className="truncate max-w-[140px] sm:max-w-[260px]">{tournamentTitle}</span>
                <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
                <span className="shrink-0">Entries</span>
              </div>
              <DashboardTitle as="h1" className="text-base sm:text-2xl leading-tight">
                Player entries
              </DashboardTitle>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link
              href={`/host/tournaments/${tournamentId}/schedule`}
              className="px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-[11px] sm:text-xs font-semibold text-slate-700 transition-colors shadow-2xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">Courts &amp; schedule</span>
              <span className="sm:hidden">Schedule</span>
            </Link>

            <Link
              href={`/host/tournaments/${tournamentId}/fixtures`}
              className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-[11px] sm:text-xs font-semibold transition-colors flex items-center gap-1 sm:gap-1.5 shadow-2xs cursor-pointer whitespace-nowrap"
            >
              <span className="hidden sm:inline">Go to fixtures</span>
              <span className="sm:hidden">Fixtures</span>
              <span className="px-1.5 sm:px-2 py-0.5 rounded-full bg-coral text-slate-950 text-[10px] font-bold">
                {totalEntries} ready
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* ============================================================ */}
      {/* 2. MAIN CONTAINER (Fluid Workspace Width, Zero Awkward Gutters) */}
      {/* ============================================================ */}
      <main className="w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5 sm:space-y-6">
        <HostPlayerRatingBoard tournamentId={tournamentId} compact />

        {/* ============================================================ */}
        {/* HERO CARD: REGISTRATIONS (1:1 Reference Match)               */}
        {/* ============================================================ */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-6 shadow-2xs space-y-3">
          <div>
            <DashboardEyebrow>Tournament roster</DashboardEyebrow>
            <DashboardSectionTitle className="mt-1">Registrations</DashboardSectionTitle>
            <DashboardLead className="text-xs sm:text-sm mt-1">
              {commercialMode === "PRIVATE_ROOM"
                ? "Private Room: add your own roster after the Room Pass is paid."
                : "Public Circuit: players register and pay online. Host cash-adds stay locked."}
            </DashboardLead>
          </div>

          {commercialMode === "PUBLIC_CIRCUIT" && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
              This event is on Public Circuit. Share the player page for online checkout. To collect cash and add players yourself, create a Private Room and buy the ₹1,499 Room Pass.
            </div>
          )}

          {commercialMode === "PRIVATE_ROOM" && !roomPassPaid && (
            <div className="rounded-xl border border-coral/30 bg-[#FFF7F5] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-700">
                Private Room is created. Pay ₹{roomPassPrice.toLocaleString("en-IN")} to unlock host-added players, Excel import and cash collection.
                {roomPassOffer ? ` ${roomPassOffer} is live on this Gelavu Room Pass.` : ""}
              </p>
              <button
                type="button"
                onClick={() => void handlePayRoomPass()}
                disabled={payingRoomPass}
                className="shrink-0 px-4 py-2 rounded-full bg-coral text-slate-950 text-xs font-black cursor-pointer disabled:opacity-50"
              >
                {payingRoomPass ? "Processing..." : `Pay ₹${roomPassPrice.toLocaleString("en-IN")} Room Pass`}
              </button>
            </div>
          )}

          {commercialMode === "PRIVATE_ROOM" && roomPassPaid && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
              Room Pass active. You can add players and collect cash offline for this invite-only event.
            </div>
          )}

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 pt-1.5">
            <button
              type="button"
              onClick={handleResetToDefaultRoster}
              className="px-3 py-2 sm:py-1.5 rounded-xl sm:rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!canHostAdd) {
                  showToast(
                    commercialMode === "PRIVATE_ROOM"
                      ? "Pay the ₹1,499 Room Pass before adding players."
                      : "Public Circuit players must register and pay online.",
                    "error",
                  );
                  return;
                }
                setIsManualModalOpen(true);
              }}
              className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer ${
                canHostAdd
                  ? "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                  : "border-slate-200 bg-slate-100 text-slate-400"
              }`}
            >
              <UserPlus className="w-3.5 h-3.5 text-slate-500" />
              <span>Add player</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!canHostAdd) {
                  showToast("Excel import is available only on a paid Private Room.", "error");
                  return;
                }
                setIsExcelModalOpen(true);
              }}
              className={`px-3 py-2 sm:py-1.5 rounded-xl sm:rounded-full border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-2xs cursor-pointer whitespace-nowrap ${
                canHostAdd
                  ? "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                  : "border-slate-200 bg-slate-100 text-slate-400"
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-coral shrink-0" />
              <span>Excel / CSV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!canHostAdd) {
                  showToast("Paper scan import is available only on a paid Private Room.", "error");
                  return;
                }
                setIsAiOcrModalOpen(true);
              }}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer ${
                canHostAdd ? "bg-coral hover:bg-coral text-slate-950" : "bg-slate-200 text-slate-500"
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>AI photo scan</span>
            </button>
          </div>
        </div>

        {/* ============================================================ */}
        {/* STAT METRICS ROW: 4 CARDS (Responsive 2x2 on Mobile)          */}
        {/* ============================================================ */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          
          {/* Card 1: Total Confirmed */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-5 shadow-2xs space-y-1">
            <span className="text-xs text-slate-500 font-medium block truncate">
              Total confirmed
            </span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                {totalEntries}
              </span>
              <span className="text-xs text-slate-400 font-normal">
                teams
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-950 mt-2 sm:mt-3" />
            <span className="text-[10px] sm:text-[11px] text-slate-400 font-medium block mt-1 truncate">
              {totalEntries} of 32 slots · full
            </span>
          </div>

          {/* Card 2: Online Public Entries */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-5 shadow-2xs space-y-1">
            <span className="text-xs text-slate-500 font-medium block truncate">
              Online public entries
            </span>
            <div className="mt-1">
              <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                {totalPublic}
              </span>
            </div>
            <div className="flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold text-coral mt-2 sm:mt-3 truncate">
              <Zap className="w-3.5 h-3.5 fill-emerald-600 text-coral shrink-0" />
              <span className="truncate">Paid via UPI / card</span>
            </div>
          </div>

          {/* Card 3: Host Imported */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-5 shadow-2xs space-y-1">
            <span className="text-xs text-slate-500 font-medium block truncate">
              Host imported
            </span>
            <div className="mt-1">
              <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                {totalHostImported}
              </span>
            </div>
            <div className="flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold text-purple-600 mt-2 sm:mt-3 truncate">
              <User className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Added by host</span>
            </div>
          </div>

          {/* Card 4: Collections Total (Exact Dark Obsidian Match) */}
          <div className="bg-navy text-white rounded-2xl p-3.5 sm:p-5 border border-slate-800 shadow-sm space-y-1">
            <span className="text-xs text-white/75 font-semibold block">
              Collections total
            </span>
            <div className="mt-1">
              <span className="text-2xl sm:text-3xl font-black text-coral font-mono tracking-tight">
                ₹{totalCollections.toLocaleString("en-IN")}
              </span>
            </div>
            <span className="text-[10px] sm:text-[11px] text-white/75 font-mono block mt-2 sm:mt-3">
              ₹1,200 / team fee
            </span>
          </div>

        </div>

        {/* ============================================================ */}
        {/* DIVISION SLOT CAPACITY (TEAM-WISE & PLAYER-WISE) + BOSS REQ */}
        {/* ============================================================ */}
        {slotCategories.length > 0 && (
          <div className="bg-white rounded-[24px] border-2 border-[#E4E4E7] p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-black text-[#0A0A0A]">
                  Division Slot Capacity (Team-wise &amp; Player-wise)
                </h2>
                <p className="text-xs text-[#6B6B70]">
                  Doubles count by teams; Singles count by individual players. Request Boss permission if a division needs more slots.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {slotCategories.map((cat) => {
                const isTeam = cat.slotUnit === "TEAM";
                const pct = cat.maxSlots > 0 ? Math.min(100, Math.round((cat.filledSlots / cat.maxSlots) * 100)) : 0;
                const latestReq = slotRequests.find((r) => r.categoryId === cat.categoryId);
                return (
                  <div
                    key={cat.categoryId}
                    className="rounded-2xl border border-[#E4E4E7] bg-[#F4F4F5] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-black text-[#0A0A0A]">
                          {cat.categoryName}
                        </p>
                        <p className="text-[11px] font-semibold text-[#6B6B70]">
                          {cat.filledSlots} / {cat.maxSlots}{" "}
                          {isTeam ? "Teams" : "Players"}
                          {isTeam ? ` (${cat.playersCount} players)` : ""}
                          {cat.waitlistCount > 0 ? ` · ${cat.waitlistCount} waitlisted` : ""}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          cat.remainingSlots === 0
                            ? "bg-[#FF5A47]/15 text-[#FF5A47]"
                            : "bg-white text-[#0A0A0A]"
                        }`}
                      >
                        {cat.remainingSlots === 0 ? "Full" : `${cat.remainingSlots} left`}
                      </span>
                    </div>

                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white">
                      <div
                        className={`h-full transition-all ${
                          cat.remainingSlots === 0 ? "bg-[#FF5A47]" : "bg-[#0A0A0A]"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      {latestReq ? (
                        <span
                          className={`text-[10px] font-bold ${
                            latestReq.status === "APPROVED"
                              ? "text-emerald-700"
                              : latestReq.status === "REJECTED"
                              ? "text-rose-600"
                              : "text-amber-700"
                          }`}
                        >
                          Boss req ({latestReq.requestedMaxSlots}): {latestReq.status}
                        </span>
                      ) : (
                        <span className="text-[10px] text-[#6B6B70]">
                          {isTeam ? "Team-wise cap" : "Player-wise cap"}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setSlotModalCat({
                            categoryId: cat.categoryId,
                            categoryName: cat.categoryName,
                            slotUnit: cat.slotUnit,
                            maxSlots: cat.maxSlots,
                          });
                          setRequestedMaxInput(String(cat.maxSlots + 8));
                          setSlotReasonInput("");
                        }}
                        className="rounded-full border border-[#0A0A0A]/20 bg-white px-2.5 py-1 text-[10px] font-extrabold text-[#0A0A0A] hover:border-[#0A0A0A] cursor-pointer"
                      >
                        + Request Slots
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {slotModalCat && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center"
            onClick={() => setSlotModalCat(null)}
          >
            <form
              onSubmit={async (ev) => {
                ev.preventDefault();
                const num = Number(requestedMaxInput);
                if (!Number.isFinite(num) || num <= slotModalCat.maxSlots) {
                  showToast(`Enter more than ${slotModalCat.maxSlots} slots`, "error");
                  return;
                }
                setSubmittingSlotReq(true);
                const res = await backendApi.requestSlotExpansion(tournamentId, {
                  categoryId: slotModalCat.categoryId,
                  requestedMaxSlots: num,
                  reason: slotReasonInput.trim() || "High demand — requesting extra capacity",
                });
                setSubmittingSlotReq(false);
                if (!res.ok) {
                  showToast(res.error || "Could not submit slot request", "error");
                  return;
                }
                showToast("Slot expansion request sent to Boss!", "success");
                setSlotModalCat(null);
                await loadSlots();
              }}
              onClick={(ev) => ev.stopPropagation()}
              className="w-full max-w-md rounded-3xl border-2 border-[#E4E4E7] bg-white p-6 space-y-4 shadow-2xl"
            >
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-[#FF5A47]">
                  Boss Permission Request
                </p>
                <h3 className="mt-1 text-lg font-black text-[#0A0A0A]">
                  Expand {slotModalCat.categoryName}
                </h3>
                <p className="text-xs text-[#6B6B70]">
                  Current limit: {slotModalCat.maxSlots}{" "}
                  {slotModalCat.slotUnit === "TEAM" ? "teams" : "players"}
                </p>
              </div>
              <label className="block space-y-1">
                <span className="text-[11px] font-bold uppercase text-[#6B6B70]">
                  New Max {slotModalCat.slotUnit === "TEAM" ? "Teams" : "Players"}
                </span>
                <input
                  type="number"
                  min={slotModalCat.maxSlots + 1}
                  value={requestedMaxInput}
                  onChange={(ev) => setRequestedMaxInput(ev.target.value)}
                  className="h-11 w-full rounded-xl border-2 border-[#E4E4E7] px-3.5 text-sm font-bold text-[#0A0A0A]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-bold uppercase text-[#6B6B70]">
                  Reason for Boss Review
                </span>
                <input
                  type="text"
                  value={slotReasonInput}
                  onChange={(ev) => setSlotReasonInput(ev.target.value)}
                  placeholder="e.g. 6 waitlisted teams, extra court booked"
                  className="h-11 w-full rounded-xl border-2 border-[#E4E4E7] px-3.5 text-xs font-semibold text-[#0A0A0A]"
                />
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSlotModalCat(null)}
                  className="h-10 rounded-xl border-2 border-[#E4E4E7] text-xs font-bold text-[#6B6B70]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingSlotReq}
                  className="h-10 rounded-xl bg-[#FF5A47] text-xs font-extrabold text-white disabled:opacity-50"
                >
                  {submittingSlotReq ? "Sending..." : "Send to Boss"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ============================================================ */}
        {/* TABLE CONTAINER: SEARCH & FILTER + ENTRANTS TABLE            */}
        {/* ============================================================ */}
        <div className="bg-white rounded-[24px] border-2 border-[#E4E4E7]">
          
          {/* Top Filter & Search Controls */}
          <div className="p-3.5 sm:p-5 border-b border-[#E4E4E7] flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative w-full md:w-80 lg:w-96">
              <Search className="w-4 h-4 text-[#6B6B70] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search player, partner or phone"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full h-10 pl-9 pr-4 rounded-xl border-2 border-[#E4E4E7] bg-[#F4F4F5] text-xs font-semibold text-[#0A0A0A] placeholder:text-[#6B6B70] focus:border-[#0A0A0A] focus:bg-white focus:outline-none transition-colors"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setActiveCategoryTab("ALL");
                  setCurrentPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs transition-all cursor-pointer whitespace-nowrap border-2 ${
                  activeCategoryTab === "ALL"
                    ? "bg-[#0A0A0A] border-[#0A0A0A] text-white font-bold"
                    : "bg-[#F4F4F5] border-[#E4E4E7] text-[#0A0A0A] hover:border-[#0A0A0A]/40 font-semibold"
                }`}
              >
                All {entries.length}
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveCategoryTab("DOUBLES");
                  setCurrentPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs transition-all cursor-pointer whitespace-nowrap border-2 ${
                  activeCategoryTab === "DOUBLES"
                    ? "bg-[#0A0A0A] border-[#0A0A0A] text-white font-bold"
                    : "bg-[#F4F4F5] border-[#E4E4E7] text-[#0A0A0A] hover:border-[#0A0A0A]/40 font-semibold"
                }`}
              >
                Doubles
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveCategoryTab("SINGLES");
                  setCurrentPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs transition-all cursor-pointer whitespace-nowrap border-2 ${
                  activeCategoryTab === "SINGLES"
                    ? "bg-[#0A0A0A] border-[#0A0A0A] text-white font-bold"
                    : "bg-[#F4F4F5] border-[#E4E4E7] text-[#0A0A0A] hover:border-[#0A0A0A]/40 font-semibold"
                }`}
              >
                Singles
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowFilters((v) => !v)}
                  className={`px-3.5 py-1.5 rounded-full border-2 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                    showFilters || activeFilterCount > 0
                      ? "bg-[#FF5A47] text-white border-[#FF5A47]"
                      : "bg-white hover:bg-[#F4F4F5] border-[#E4E4E7] text-[#0A0A0A]"
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Filter</span>
                  {activeFilterCount > 0 && (
                    <span className="ml-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-coral px-1 text-[10px] font-black text-white">
                      {activeFilterCount}
                    </span>
                  )}
                </button>

                <EntriesFilterPopover
                  open={showFilters}
                  onClose={() => setShowFilters(false)}
                  statusFilter={statusFilter}
                  onChangeStatus={(v) => {
                    setStatusFilter(v);
                    setCurrentPage(1);
                  }}
                  skillFilter={skillFilter}
                  onChangeSkill={(v) => {
                    setSkillFilter(v);
                    setCurrentPage(1);
                  }}
                  sourceFilter={sourceFilter}
                  onChangeSource={(v) => {
                    setSourceFilter(v);
                    setCurrentPage(1);
                  }}
                  onClearAll={() => {
                    setStatusFilter("ALL");
                    setSkillFilter("ALL");
                    setSourceFilter("ALL");
                    setCurrentPage(1);
                  }}
                  resultCount={filteredEntries.length}
                />
              </div>
            </div>
          </div>

          {activeFilterCount > 0 && (
            <div className="px-4 py-2.5 bg-[#FAF8F4] border-b border-slate-100 flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Active:
              </span>
              {statusFilter !== "ALL" && (
                <button
                  type="button"
                  onClick={() => setStatusFilter("ALL")}
                  className="inline-flex items-center gap-1 rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 hover:border-coral cursor-pointer"
                >
                  <span>Status: {statusFilter}</span>
                  <span className="text-coral">×</span>
                </button>
              )}
              {skillFilter !== "ALL" && (
                <button
                  type="button"
                  onClick={() => setSkillFilter("ALL")}
                  className="inline-flex items-center gap-1 rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 hover:border-coral cursor-pointer"
                >
                  <span>Skill: {skillFilter}</span>
                  <span className="text-coral">×</span>
                </button>
              )}
              {sourceFilter !== "ALL" && (
                <button
                  type="button"
                  onClick={() => setSourceFilter("ALL")}
                  className="inline-flex items-center gap-1 rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 hover:border-coral cursor-pointer"
                >
                  <span>Source: {sourceFilter}</span>
                  <span className="text-coral">×</span>
                </button>
              )}
            </div>
          )}

          {/* Mobile Card List (No horizontal scroll) */}
          <div className="divide-y divide-slate-100 md:hidden">
            {paginatedEntries.map((e, idx) => {
              const globalIdx = (currentPage - 1) * itemsPerPage + idx + 1;
              const isExpanded = expandedId === e.id;
              return (
                <div
                  key={e.id}
                  className={`transition-colors ${isExpanded ? "bg-slate-50/90" : "bg-white"}`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId((prev) => (prev === e.id ? null : e.id))}
                    aria-expanded={isExpanded}
                    className="w-full px-4 py-3.5 text-left"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-bold text-slate-400">
                            #{globalIdx}
                          </span>
                          <p className="text-sm font-bold leading-snug text-slate-900">
                            {e.name}
                            {e.partnerName && (
                              <span className="font-bold text-slate-900"> &amp; {e.partnerName}</span>
                            )}
                          </p>
                        </div>
                        <p className="mt-1 text-xs font-medium text-slate-500">
                          {e.category} · <span className="font-mono text-slate-800">{e.fee}</span>
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {e.status === "CONFIRMED" && e.sourceBadge === "HOST_MANUAL" ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-purple-200 bg-purple-50 px-2 py-0.5 text-[10px] font-bold text-purple-800">
                            Host
                          </span>
                        ) : e.status === "CONFIRMED" ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            Confirmed
                          </span>
                        ) : e.status === "PENDING_PAYMENT" ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-coral/40 bg-coral/10 px-2 py-0.5 text-[10px] font-bold text-navy">
                            Pending
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                            Waitlist
                          </span>
                        )}
                        <ChevronDown
                          className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                            isExpanded ? "rotate-180 text-slate-800" : ""
                          }`}
                        />
                      </div>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="border-t border-slate-100 px-4 pb-4 pt-3 space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Contact
                          </p>
                          <p className="mt-0.5 font-mono text-xs font-semibold text-slate-800">
                            {e.phone || "No phone"}
                          </p>
                          <p className="mt-0.5 break-all text-[11px] text-slate-500">
                            {e.email || "No email"}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Payment
                          </p>
                          <p className="mt-0.5 text-xs font-bold text-slate-900">
                            {e.fee} · {e.method}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {e.sourceBadge === "HOST_MANUAL"
                              ? "Added by host"
                              : e.sourceBadge === "EXCEL_IMPORT"
                              ? "Excel import"
                              : e.sourceBadge === "AI_OCR"
                              ? "AI photo scan"
                              : "Online sign-up"}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <div className="flex flex-col items-end gap-1">
                          <PlayoSkillBadge
                            level={e.skillLevel || "Beginner"}
                            progress={
                              e.skillLevel === "Amateur"
                                ? 45
                                : e.skillLevel === "Intermediate"
                                ? 65
                                : e.skillLevel === "Advanced"
                                ? 82
                                : e.skillLevel === "Professional"
                                ? 95
                                : 30
                            }
                          />
                          {e.hostSkillCount && e.hostSkillCount > 0 && e.hostSkillAvg != null ? (
                            <span className="text-[10px] font-bold text-emerald-700">
                              Career host avg {Number(e.hostSkillAvg).toFixed(1)} · {e.hostSkillCount}
                            </span>
                          ) : e.genuineSkillSource && e.genuineSkillSource !== "SELF" && e.genuineSkillScore != null ? (
                            <span className="text-[10px] font-bold text-emerald-700">
                              Career rating {Number(e.genuineSkillScore).toFixed(1)} · carried in
                            </span>
                          ) : (
                            <span className="text-[10px] font-semibold text-slate-400">
                              Self-assessed until a host rates
                            </span>
                          )}
                          {e.partnerName && e.partnerGenuineSkillSource && e.partnerGenuineSkillSource !== "SELF" && e.partnerGenuineSkillScore != null ? (
                            <span className="text-[10px] font-bold text-emerald-700">
                              {e.partnerName}: career {Number(e.partnerGenuineSkillScore).toFixed(1)}
                            </span>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteEntry(e.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700"
                        >
                          <Trash2 className="h-3 w-3" />
                          Remove
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop Table Header & Rows */}
          <div className="hidden md:block overflow-x-auto min-w-full">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-black uppercase tracking-wider text-slate-400 bg-white">
                  <th className="py-3 px-3 sm:px-4 w-12 text-center font-mono">#</th>
                  <th className="py-3 px-3 sm:px-4">PLAYER / TEAM</th>
                  <th className="py-3 px-3 sm:px-4">CATEGORY &amp; LEVEL</th>
                  <th className="py-3 px-3 sm:px-4">STATUS</th>
                  <th className="py-3 px-3 sm:px-4 text-right">METHOD</th>
                  <th className="py-3 px-3 sm:px-4 w-12 text-center"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {paginatedEntries.map((e, idx) => {
                  const globalIdx = (currentPage - 1) * itemsPerPage + idx + 1;
                  const isExpanded = expandedId === e.id;
                  return (
                    <React.Fragment key={e.id}>
                      <tr
                        onClick={() => setExpandedId((prev) => (prev === e.id ? null : e.id))}
                        aria-expanded={isExpanded}
                        className={`cursor-pointer transition-colors ${
                          isExpanded ? "bg-slate-50/90" : "hover:bg-slate-50/70"
                        }`}
                      >
                        {/* # Number */}
                        <td className="py-4 px-4 text-center font-mono text-slate-400 text-xs">
                          {globalIdx}
                        </td>

                        {/* Player / Team */}
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-1.5 font-bold text-slate-900 text-xs">
                            <span>
                              {e.name}
                              {e.partnerName && (
                                <span className="text-slate-900 font-bold"> &amp; {e.partnerName}</span>
                              )}
                            </span>
                            <ChevronDown
                              className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${
                                isExpanded ? "rotate-180 text-slate-700" : ""
                              }`}
                            />
                          </div>
                          <span className="text-[11px] text-slate-400 font-mono block mt-0.5">
                            {e.phone}
                          </span>
                        </td>

                        {/* Category & Level */}
                        <td className="py-4 px-4">
                          <span className="font-semibold text-slate-900 block text-xs">
                            {e.category}
                          </span>
                          <div className="mt-1">
                            <PlayoSkillBadge
                              level={e.skillLevel || "Beginner"}
                              progress={
                                e.skillLevel === "Amateur"
                                  ? 45 // exact half-fill matching Playo reference screenshot
                                  : e.skillLevel === "Intermediate"
                                  ? 65
                                  : e.skillLevel === "Advanced"
                                  ? 82
                                  : e.skillLevel === "Professional"
                                  ? 95
                                  : 30
                              }
                            />
                            {e.hostSkillCount && e.hostSkillCount > 0 && e.hostSkillAvg != null ? (
                              <span className="mt-0.5 block text-[10px] font-bold text-emerald-700">
                                Career host avg {Number(e.hostSkillAvg).toFixed(1)} · {e.hostSkillCount}
                              </span>
                            ) : e.genuineSkillSource && e.genuineSkillSource !== "SELF" && e.genuineSkillScore != null ? (
                              <span className="mt-0.5 block text-[10px] font-bold text-emerald-700">
                                Career rating {Number(e.genuineSkillScore).toFixed(1)} · carried in
                              </span>
                            ) : (
                              <span className="mt-0.5 block text-[10px] font-semibold text-slate-400">
                                Self-assessed until a host rates
                              </span>
                            )}
                            {e.partnerName && e.partnerGenuineSkillSource && e.partnerGenuineSkillSource !== "SELF" && e.partnerGenuineSkillScore != null ? (
                              <span className="mt-0.5 block text-[10px] font-bold text-emerald-700">
                                {e.partnerName}: career {Number(e.partnerGenuineSkillScore).toFixed(1)}
                              </span>
                            ) : null}
                          </div>
                        </td>

                        {/* Status */}
                        <td className="py-4 px-4">
                          {e.status === "CONFIRMED" && e.sourceBadge === "HOST_MANUAL" ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-purple-800 bg-purple-50 border border-purple-200/80">
                              <User className="w-3 h-3 text-purple-600" />
                              <span>Added by host</span>
                            </span>
                          ) : e.status === "CONFIRMED" ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200/80">
                              <CheckCircle2 className="w-3 h-3 text-coral" />
                              <span>Confirmed</span>
                            </span>
                          ) : e.status === "PENDING_PAYMENT" ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-navy bg-coral/10 border border-coral/40/80">
                              <Clock className="w-3 h-3 text-coral" />
                              <span>Pending · 06:42</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-slate-600 bg-slate-100 border border-slate-200">
                              <span>Waitlisted</span>
                            </span>
                          )}
                        </td>

                        {/* Method & Fee */}
                        <td className="py-4 px-4 text-right">
                          <span className="font-bold text-slate-900 font-mono text-xs block">
                            {e.fee}
                          </span>
                          <span className="text-[11px] text-slate-400 block mt-0.5">
                            {e.status === "WAITLIST"
                              ? "Auto-promote"
                              : e.status === "PENDING_PAYMENT"
                              ? "Slot held"
                              : e.method}
                          </span>
                        </td>

                        {/* Delete Action */}
                        <td className="py-4 px-4 text-center">
                          <button
                            type="button"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              handleDeleteEntry(e.id);
                            }}
                            title="Remove entry"
                            className="p-1.5 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50/80">
                          <td colSpan={6} className="px-4 py-4 sm:px-6 border-t border-slate-100">
                            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  Player
                                </p>
                                <p className="mt-0.5 text-xs font-bold text-slate-900">{e.name}</p>
                                <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                                  {e.phone || "No phone"}
                                </p>
                                <p className="mt-0.5 truncate text-[11px] text-slate-500">
                                  {e.email || "No email"}
                                </p>
                              </div>
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  Partner &amp; division
                                </p>
                                <p className="mt-0.5 text-xs font-bold text-slate-900">
                                  {e.partnerName || "Singles / Solo"}
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-500">
                                  {e.category}
                                </p>
                              </div>
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  Payment
                                </p>
                                <p className="mt-0.5 text-xs font-bold text-slate-900">
                                  {e.fee} · {e.method}
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-500">
                                  {e.status === "CONFIRMED"
                                    ? "Paid & confirmed"
                                    : e.status === "PENDING_PAYMENT"
                                    ? "Awaiting payment"
                                    : "On waitlist"}
                                </p>
                              </div>
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  Skill &amp; registration
                                </p>
                                <p className="mt-0.5 text-xs font-bold text-slate-900">
                                  {e.skillLevel || "Beginner"}
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-500">
                                  {e.hostSkillCount && e.hostSkillCount > 0 && e.hostSkillAvg != null
                                    ? `Career host avg ${Number(e.hostSkillAvg).toFixed(1)} from ${e.hostSkillCount} rating${e.hostSkillCount === 1 ? "" : "s"}`
                                    : e.genuineSkillSource && e.genuineSkillSource !== "SELF" && e.genuineSkillScore != null
                                      ? `Career rating ${Number(e.genuineSkillScore).toFixed(1)} carried from earlier play`
                                      : "Self-assessed until a host rates"}
                                  {e.partnerName
                                    ? e.partnerGenuineSkillSource && e.partnerGenuineSkillSource !== "SELF" && e.partnerGenuineSkillScore != null
                                      ? ` · ${e.partnerName} career ${Number(e.partnerGenuineSkillScore).toFixed(1)}`
                                      : ` · ${e.partnerName} not host-rated yet`
                                    : ""}
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-500">
                                  {e.sourceBadge === "HOST_MANUAL"
                                    ? "Added by host"
                                    : e.sourceBadge === "EXCEL_IMPORT"
                                    ? "Excel import"
                                    : e.sourceBadge === "AI_OCR"
                                    ? "AI photo scan"
                                    : "Online sign-up"}
                                </p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Table Footer with Showing Count & Pagination */}
          <div className="p-4 sm:px-6 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium">
              Showing {paginatedEntries.length} of {filteredEntries.length} entries
            </span>

            <div className="flex items-center gap-1.5">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setCurrentPage(p)}
                  className={`w-6 h-6 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center justify-center ${
                    currentPage === p
                      ? "bg-slate-950 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

        </div>

      </main>

      {/* ============================================================ */}
      {/* MODAL 1: ADD SINGLE PLAYER MANUALLY                           */}
      {/* ============================================================ */}
      {isManualModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-slate-700" />
                <span>Add player manually</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsManualModalOpen(false)}
                className="w-7 h-7 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddManual} className="space-y-3.5">
              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
                  PLAYER NAME *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Varun Shenoy"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  required
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-900 focus:border-coral/30 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
                  PHONE (WHATSAPP)
                </label>
                <input
                  type="text"
                  placeholder="+91 98765 43210"
                  value={manualPhone}
                  onChange={(e) => setManualPhone(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-900 focus:border-coral/30 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
                  CATEGORY
                </label>
                <CustomDropdown
                  value={manualCategory}
                  onChange={setManualCategory}
                  options={[
                    { value: "Men's Doubles", label: "Men's Doubles", badge: "Pairs" },
                    { value: "Mixed Doubles", label: "Mixed Doubles", badge: "Combo" },
                    { value: "Men's Singles", label: "Men's Singles", badge: "1v1" },
                    { value: "Women's Singles", label: "Women's Singles", badge: "1v1" },
                  ]}
                />
              </div>

              {manualCategory.includes("Doubles") && (
                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
                    PARTNER NAME
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Karthik Prabhu"
                    value={manualPartner}
                    onChange={(e) => setManualPartner(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-900 focus:border-coral/30 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
                  SKILL LEVEL
                </label>
                <CustomDropdown
                  value={manualSkillLevel}
                  onChange={(v) => setManualSkillLevel(v as PlayoSkillLevel)}
                  options={[
                    { value: "Intermediate", label: "Intermediate", badge: "Level 4" },
                    { value: "Amateur", label: "Amateur", badge: "Level 3" },
                    { value: "Advanced", label: "Advanced", badge: "Level 5" },
                    { value: "Professional", label: "Professional", badge: "Pro" },
                    { value: "Beginner", label: "Beginner", badge: "Level 2" },
                  ]}
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsManualModalOpen(false)}
                  className="px-4 py-2 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                >
                  Add player
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 2: UPLOAD EXCEL / CSV                                   */}
      {/* ============================================================ */}
      {isExcelModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="relative w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-coral" />
                <span>Upload Excel / CSV Entries</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsExcelModalOpen(false);
                  setParsedExcelRows([]);
                }}
                className="w-7 h-7 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              {/* File Dropzone */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileUpload}
                className="hidden"
              />
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-200 hover:border-coral/30 hover:bg-coral/10/20 rounded-2xl p-6 text-center cursor-pointer transition-all"
              >
                <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-900">
                  Click to select spreadsheet (.xlsx, .csv)
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Supports player names, phone, category, partner, and payment status
                </p>
                {excelFileName && (
                  <span className="mt-2 inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                    ✓ {excelFileName}
                  </span>
                )}
              </div>

              {/* Template Buttons */}
              <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <span className="text-slate-600 font-medium">Templates:</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadXlsxTemplate}
                    className="px-3 py-1 rounded-full bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3 h-3 text-slate-500" />
                    <span>.XLSX</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="px-3 py-1 rounded-full bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3 h-3 text-slate-500" />
                    <span>.CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyHeaderRow}
                    className="px-3 py-1 rounded-full bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    {copiedHeaders ? <Check className="w-3 h-3 text-coral" /> : <Copy className="w-3 h-3 text-slate-500" />}
                    <span>Copy Headers</span>
                  </button>
                </div>
              </div>

              {/* Preview Parsed Rows */}
              {parsedExcelRows.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-900 block">
                    Parsed {parsedExcelRows.length} Entrants:
                  </span>
                  <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
                    {parsedExcelRows.slice(0, 10).map((r, i) => (
                      <div key={i} className="p-2.5 flex items-center justify-between">
                        <div>
                          <strong className="text-slate-900 font-bold">{r.name}</strong>
                          {r.partnerName && <span className="text-slate-600"> &amp; {r.partnerName}</span>}
                          <span className="text-slate-400 block text-[11px]">{r.phone} · {r.category}</span>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                          {r.paymentStatus}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsExcelModalOpen(false);
                    setParsedExcelRows([]);
                  }}
                  className="px-4 py-2 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmExcelImport}
                  disabled={parsedExcelRows.length === 0}
                  className="px-5 py-2 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
                >
                  Commit {parsedExcelRows.length} to Roster
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 3: AI PHOTO SCAN                                        */}
      {/* ============================================================ */}
      {isAiOcrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="relative w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Camera className="w-4 h-4 text-coral" />
                <span>AI Photo Scan (Paper &amp; WhatsApp)</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsAiOcrModalOpen(false);
                  setOcrResults([]);
                }}
                className="w-7 h-7 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <p className="text-xs text-slate-500">
                Take or upload a photo of handwritten entries or WhatsApp registration lists.
              </p>

              {/* Test Scan Buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => runOcrScanningSimulation("test-paper-url")}
                  className="flex-1 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-slate-500" />
                  <span>Scan Paper Sheet Sample</span>
                </button>
              </div>

              {isOcrScanning && (
                <div className="p-4 rounded-xl bg-coral/10 border border-coral/40 text-center space-y-2">
                  <div className="w-6 h-6 border-2 border-coral/30 border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-xs font-bold text-navy">{ocrScanStep}</p>
                </div>
              )}

              {ocrResults.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">
                      Extracted {ocrResults.length} Entrants:
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowRawOcrText(!showRawOcrText)}
                      className="text-[11px] font-semibold text-slate-500 hover:text-slate-800"
                    >
                      {showRawOcrText ? "Hide text" : "View raw text"}
                    </button>
                  </div>

                  {showRawOcrText && (
                    <pre className="p-2.5 rounded-xl bg-slate-900 text-slate-200 text-[11px] font-mono whitespace-pre-wrap max-h-32 overflow-y-auto">
                      {ocrRawText}
                    </pre>
                  )}

                  <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
                    {ocrResults.map((r) => (
                      <div key={r.id} className="p-2.5 flex items-center justify-between">
                        <div>
                          <strong className="text-slate-900 font-bold">{r.name}</strong>
                          {r.partnerName && <span className="text-slate-600"> &amp; {r.partnerName}</span>}
                          <span className="text-slate-400 block text-[11px]">{r.phone} · {r.category}</span>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                          {r.confidence}% confidence
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsAiOcrModalOpen(false);
                    setOcrResults([]);
                  }}
                  className="px-4 py-2 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAiOcrImport}
                  disabled={ocrResults.length === 0}
                  className="px-5 py-2 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
                >
                  Import {ocrResults.length} to Roster
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* 6. RESET CONFIRMATION DIALOG (No Native confirm())           */}
      {/* ============================================================ */}
      {isResetConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-coral/100/10 border border-coral/30 text-coral flex items-center justify-center shrink-0">
                <RotateCcw className="w-5 h-5 stroke-[2.2]" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900 leading-tight">
                  Reset Tournament Roster?
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  This will restore the original 32 seeded tournament entries. Any custom players added via spreadsheet or camera scan will be removed.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsResetConfirmOpen(false)}
                className="px-4 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmResetRoster}
                className="px-5 py-2 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
