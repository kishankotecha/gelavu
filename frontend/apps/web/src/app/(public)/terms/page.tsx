import Link from "next/link";

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-transparent px-4 py-16 text-[#eef0f3]">
      <div className="mx-auto max-w-3xl space-y-5 rounded-3xl border border-white/10 bg-[#0d1016] p-8 sm:p-10">
        <p className="text-xs font-black uppercase tracking-[0.18em] text-[#ffc300]">Legal</p>
        <h1 className="text-4xl font-black tracking-tight text-white">Terms</h1>
        <p className="text-sm leading-relaxed text-[#b4bac3]">
          Public Circuit players pay the entry fee plus the Gelavu convenience fee. The host receives the entry fee after
          the event and complaint window. Private Room hosts buy a Room Pass before adding players and collecting cash.
        </p>
        <p className="text-sm leading-relaxed text-[#b4bac3]">
          Ratings are optional and never block fixtures, lock, or payouts. Doubles partners are suggested; players invite
          and accept. Gelavu does not auto-assign partners.
        </p>
        <Link href="/" className="inline-flex items-center text-sm font-bold text-[#ffc300] hover:underline">
          ← Back to home
        </Link>
      </div>
    </main>
  );
}
