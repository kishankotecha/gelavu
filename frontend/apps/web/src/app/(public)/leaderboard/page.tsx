import { RankingsDirectory } from "@/features/rankings/RankingsDirectory";

export default function LeaderboardPage() {
  return (
    <div className="min-h-screen bg-transparent text-white pb-20">
      <div className="container mx-auto px-4 sm:px-6 py-8 max-w-6xl">
        <RankingsDirectory />
      </div>
    </div>
  );
}
