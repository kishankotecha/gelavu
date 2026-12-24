import Link from "next/link";

export default function RefundsPage() {
  return (
    <main className="min-h-screen bg-[#F6F5F0] px-4 py-16 text-navy">
      <div className="mx-auto max-w-3xl space-y-4">
        <p className="text-xs font-black uppercase tracking-wider text-coral">Legal</p>
        <h1 className="text-4xl font-black tracking-tight">Refund policy</h1>
        <p className="text-sm leading-relaxed text-navy/70">
          If a Public Circuit event is cancelled, player entry payments including the Gelavu convenience fee are refunded.
          Host Studio and Room Pass fees stay with the published product once access is used.
        </p>
        <p className="text-sm leading-relaxed text-navy/70">
          If a payment succeeds but the entry cannot be confirmed, contact support with the payment ID. Wallet refunds
          credit the Gelavu Wallet.
        </p>
        <Link href="/" className="text-sm font-bold text-coral">Back to home</Link>
      </div>
    </main>
  );
}
