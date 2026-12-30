import React from "react";
import { Trophy, Award, Calendar, Sparkles } from "lucide-react";
import { formatMoney } from "@/utils/formatters";

export default function WinnersPage() {
  const winners = [
    {
      id: "w-1",
      tournamentTitle: "Karnataka State Badminton Super Open",
      champion: "Kavya Murthy",
      runnerUp: "Ananya Deshmukh",
      sport: "Badminton",
      category: "Women's Singles",
      date: "Nov 15, 2026",
      prize: 40000,
    },
    {
      id: "w-2",
      tournamentTitle: "Bengaluru Pickleball Masters Cup",
      champion: "Pranav Gowda & Vikram Singhania",
      runnerUp: "Siddharth Rao & Manjunath K",
      sport: "Pickleball",
      category: "Men's Doubles",
      date: "Nov 10, 2026",
      prize: 35000,
    },
  ];

  return (
    <div className="min-h-screen bg-transparent text-white pb-20">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-coral/30 bg-coral/10 text-coral text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-coral" />
            <span>Hall of Champions</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Tournament Winners
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed font-normal">
            Celebrating the grit, talent, and championship victories of grassroots athletes across India.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
          {winners.map((win) => (
            <div
              key={win.id}
              className="rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-7 shadow-xl relative overflow-hidden backdrop-blur-sm hover:border-coral/40 transition-all"
            >
              <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none" aria-hidden="true">
                <Trophy className="w-32 h-32 text-coral" />
              </div>

              <div className="flex items-center justify-between text-xs text-slate-300 mb-3">
                <span className="font-bold text-coral uppercase tracking-wider">{win.sport}</span>
                <span className="flex items-center gap-1.5 text-slate-400">
                  <Calendar className="w-3.5 h-3.5" /> {win.date}
                </span>
              </div>

              <h2 className="text-lg sm:text-xl font-bold text-white mb-1">{win.tournamentTitle}</h2>
              <p className="text-xs text-coral font-semibold mb-6">{win.category}</p>

              <div className="space-y-3 bg-white/5 p-4 rounded-2xl border border-white/10">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-coral flex items-center gap-1.5">
                    <Trophy className="w-4 h-4 text-coral" /> Champion:
                  </span>
                  <span className="text-sm font-black text-white">{win.champion}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-slate-400" /> Runner-up:
                  </span>
                  <span className="font-semibold text-slate-200">{win.runnerUp}</span>
                </div>
                <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Prize Awarded:</span>
                  <span className="font-bold text-coral text-sm">{formatMoney(win.prize)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
