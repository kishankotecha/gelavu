import Link from "next/link";

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#F6F5F0] px-4 py-16 text-navy">
      <div className="mx-auto max-w-3xl space-y-4">
        <p className="text-xs font-black uppercase tracking-wider text-coral">Legal</p>
        <h1 className="text-4xl font-black tracking-tight">Terms</h1>
        <p className="text-sm leading-relaxed text-navy/70">
          Public Circuit players pay the entry fee plus the Gelavu convenience fee. The host receives the entry fee after
          the event and complaint window. Private Room hosts buy a Room Pass before adding players and collecting cash.
        </p>
        <p className="text-sm leading-relaxed text-navy/70">
          Ratings are optional and never block fixtures, lock, or payouts. Doubles partners are suggested; players invite
          and accept. Gelavu does not auto-assign partners.
        </p>
        <Link href="/" className="text-sm font-bold text-coral">Back to home</Link>
      </div>
    </main>
  );
}
