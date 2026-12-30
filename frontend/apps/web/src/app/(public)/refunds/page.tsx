import Link from "next/link";

export default function RefundsPage() {
  return (
    <main className="min-h-screen bg-transparent px-4 py-16 text-[#eef0f3]">
      <div className="mx-auto max-w-3xl space-y-5 rounded-3xl border border-white/10 bg-[#0d1016] p-8 sm:p-10">
        <p className="text-xs font-black uppercase tracking-[0.18em] text-[#ffc300]">Legal</p>
        <h1 className="text-4xl font-black tracking-tight text-white">Refund policy</h1>
        <p className="text-sm leading-relaxed text-[#b4bac3]">
          If a Public Circuit event is cancelled, player entry payments including the Gelavu convenience fee are refunded.
          Host Studio and Room Pass fees stay with the published product once access is used.
        </p>
        <p className="text-sm leading-relaxed text-[#b4bac3]">
          If a payment succeeds but the entry cannot be confirmed, contact support with the payment ID. Wallet refunds
          credit the Gelavu Wallet.
        </p>
        <Link href="/" className="inline-flex items-center text-sm font-bold text-[#ffc300] hover:underline">
          ← Back to home
        </Link>
      </div>
    </main>
  );
}
