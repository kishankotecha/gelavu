import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#F6F5F0] px-4 py-16 text-navy">
      <div className="mx-auto max-w-3xl space-y-4">
        <p className="text-xs font-black uppercase tracking-wider text-coral">Legal</p>
        <h1 className="text-4xl font-black tracking-tight">Privacy</h1>
        <p className="text-sm leading-relaxed text-navy/70">
          Gelavu stores the account, tournament, payment, and rating data needed to run events. Player phone numbers and
          emails stay with the host roster and are not shown on public tournament pages.
        </p>
        <p className="text-sm leading-relaxed text-navy/70">
          Support questions that include wallet or KYC status are answered from Gelavu records. Those private details are
          not sent to the language model.
        </p>
        <Link href="/" className="text-sm font-bold text-coral">Back to home</Link>
      </div>
    </main>
  );
}
