import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-transparent px-4 py-16 text-[#eef0f3]">
      <div className="mx-auto max-w-3xl space-y-5 rounded-3xl border border-white/10 bg-[#0d1016] p-8 sm:p-10">
        <p className="text-xs font-black uppercase tracking-[0.18em] text-[#ffc300]">Legal</p>
        <h1 className="text-4xl font-black tracking-tight text-white">Privacy</h1>
        <p className="text-sm leading-relaxed text-[#b4bac3]">
          Gelavu stores the account, tournament, payment, and rating data needed to run events. Player phone numbers and
          emails stay with the host roster and are not shown on public tournament pages.
        </p>
        <p className="text-sm leading-relaxed text-[#b4bac3]">
          Support questions that include wallet or KYC status are answered from Gelavu records. Those private details are
          not sent to the language model.
        </p>
        <Link href="/" className="inline-flex items-center text-sm font-bold text-[#ffc300] hover:underline">
          ← Back to home
        </Link>
      </div>
    </main>
  );
}
