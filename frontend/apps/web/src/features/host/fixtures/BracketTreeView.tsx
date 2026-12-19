"use client";

import {
  Fragment,
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import { Crown, Edit3, QrCode, Search } from "lucide-react";
import type { FixtureMatchItem } from "./PoolsAndBracketView";
import { Select } from "../courts/Select";

/* ───── Types ─────────────────────────────────────────────────────── */

type MatchStatus = "UPCOMING" | "LIVE" | "COMPLETED";
type MatchHandler = (match: FixtureMatchItem) => void;

interface MatchActions {
  onOpenQr: MatchHandler;
  onOpenEdit: MatchHandler;
}

/** What the person picked. "tree" may be shown as the full tree or as the paged "stack" bracket. */
type ViewMode = "tree" | "rounds" | "courts";
type Mode = ViewMode | "stack";
type StatusFilter = "ALL" | MatchStatus;

interface Filters {
  query: string;
  court: string;
  status: StatusFilter;
}

interface Round {
  name: string;
  items: FixtureMatchItem[];
}

interface Section {
  key: string;
  title: string;
  items: FixtureMatchItem[];
  count: number;
}

/** One page of the small-screen bracket: a middle match and the two matches that feed it. */
interface Unit {
  key: string;
  parent: FixtureMatchItem;
  parentRound: string;
  childRound?: string;
  left?: FixtureMatchItem;
  right?: FixtureMatchItem;
  hasFeeders: boolean;
  isFinal: boolean;
}

/* ───── Constants ─────────────────────────────────────────────────── */

const COL = 230;
const LINK = 48;
const CENTER = 260;
const SLOT = 190;
const CONN = 18;

const TREE_COL = "w-[230px]";
const TREE_LINK = "w-12";
const TREE_CENTER = "w-[260px]";
const STACK_GRID = "grid-cols-[minmax(0,1fr)_18px_minmax(0,1fr)_18px_minmax(0,1fr)]";

const MIN_SCALE = 0.6;
const ROWS = 3;
const CALM_AFTER = 12;
const MAX_DELAY_MS = 1600;
const SIDE_BY_SIDE_MIN_PX = 200;

const ALL = "ALL";
const AUTO = "AUTO";
const EXTRA_ROUND = /third|3rd|bronze/i;
const RESPECT_REDUCED_MOTION = false;

const motion = (cls: string) => (RESPECT_REDUCED_MOTION ? `${cls} motion-reduce:animate-none` : cls);

const KEYFRAMES = `
@keyframes bv-enter{from{opacity:0;transform:translateY(22px) scale(.92);filter:blur(8px)}to{opacity:1;transform:none;filter:blur(0)}}
@keyframes bv-pop{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:none}}
@keyframes bv-spin{to{transform:rotate(360deg)}}
@keyframes bv-float{0%, 100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
@keyframes bv-twinkle{0%, 100%{opacity:.35;transform:scale(.8) rotate(0)}50%{opacity:1;transform:scale(1.25) rotate(20deg)}}
@keyframes pt-in{from{opacity:0}}
@keyframes pt-trophy{0%{opacity:0;transform:translateY(60vh) scale(.2) rotate(-25deg)}55%{opacity:1;transform:translateY(-28px) scale(1.18) rotate(8deg)}72%{transform:translateY(8px) scale(.94, 1.06) rotate(-5deg)}86%{transform:translateY(-4px) scale(1.03, .97) rotate(2deg)}100%{transform:none}}
@keyframes pt-ring{from{opacity:.9;transform:scale(.2)}to{opacity:0;transform:scale(3.2)}}
@keyframes pt-cannon{0%, 100%{transform:none}6%{transform:scale(1.25, .75)}14%{transform:scale(.9, 1.15) translateY(-12px)}24%{transform:none}}
@keyframes pt-shot{0%{opacity:1;transform:translate(0, 0) scale(.3);animation-timing-function:cubic-bezier(.1,.8,.3,1)}40%{opacity:1;transform:translate(var(--x), var(--y)) rotate(360deg);animation-timing-function:cubic-bezier(.5,0,.9,.6)}100%{opacity:0;transform:translate(calc(var(--x) * 1.2), calc(var(--y) + 55vh)) rotate(900deg) rotateX(720deg)}}
@keyframes pt-spark{0%{opacity:0;transform:rotate(var(--a)) translateY(0)}10%{opacity:1}70%, 100%{opacity:0;transform:rotate(var(--a)) translateY(-90px) scaleY(.3)}}
@keyframes ar-left{from{opacity:0;transform:perspective(900px) translateX(-140px) rotateY(75deg);filter:blur(6px)}to{opacity:1;transform:none;filter:blur(0)}}
@keyframes ar-right{from{opacity:0;transform:perspective(900px) translateX(140px) rotateY(-75deg);filter:blur(6px)}to{opacity:1;transform:none;filter:blur(0)}}
@keyframes ar-drop{0%{opacity:0;transform:translateY(-160px) scale(1.6)}60%{opacity:1;transform:translateY(14px) scale(.92)}80%{transform:translateY(-6px) scale(1.04)}100%{opacity:1;transform:none}}
@keyframes ar-flow{to{stroke-dashoffset:-44}}
@keyframes ar-dots{to{stroke-dashoffset:-60}}
@keyframes ar-shimmer{to{background-position:-200% 0}}
@keyframes ar-vs{0%, 100%{transform:scale(1) rotate(-8deg);box-shadow:0 0 0 0 rgba(239,68,68,.6)}50%{transform:scale(1.25) rotate(8deg);box-shadow:0 0 0 9px rgba(239,68,68,0)}}
`;

const ANIM = {
  enter: motion("animate-[bv-enter_.8s_cubic-bezier(.16,1,.3,1)_backwards]"),
  pop: motion("animate-[bv-pop_.5s_cubic-bezier(.34,1.56,.64,1)_backwards]"),
  float: motion("animate-[bv-float_3s_ease-in-out_infinite]"),
  twinkle: motion("animate-[bv-twinkle_2s_ease-in-out_infinite]"),
  rays: motion("animate-[bv-spin_18s_linear_infinite]"),
  orbit: motion("animate-[bv-spin_3.5s_linear_infinite]"),
  fade: motion("animate-[pt-in_.3s_ease-out_backwards]"),
  trophyIn: motion("animate-[pt-trophy_1.3s_cubic-bezier(.25,.8,.3,1)_.15s_backwards]"),
  ring: motion("animate-[pt-ring_1.2s_ease-out_.8s_3_both]"),
  cannon: motion("animate-[pt-cannon_1.5s_ease-out_3_both]"),
  shot: motion("animate-[pt-shot_2.6s_3_both]"),
  spark: motion("animate-[pt-spark_1.5s_ease-out_infinite_both]"),
  left: motion("animate-[ar-left_1s_cubic-bezier(.16,1,.3,1)_backwards]"),
  right: motion("animate-[ar-right_1s_cubic-bezier(.16,1,.3,1)_backwards]"),
  drop: motion("animate-[ar-drop_1.1s_ease-out_backwards]"),
  flow: motion("animate-[ar-flow_.9s_linear_infinite]"),
  dots: motion("animate-[ar-dots_.8s_linear_infinite]"),
  vs: motion("animate-[ar-vs_1.4s_ease-in-out_infinite]"),
} as const;

const TITLE = "text-[#0F172A]";

const ACCENT_HEX = { green: "#10B981", red: "#EF4444", ink: "#0F172A" } as const;
type Accent = keyof typeof ACCENT_HEX;

const PARTY_BG = ["bg-emerald-400", "bg-amber-400", "bg-rose-400", "bg-blue-400", "bg-purple-400", "bg-white"] as const;

/* ───── Helpers ───────────────────────────────────────────────────── */

const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(" ");
const delay = (ms: number): CSSProperties => ({ animationDelay: `${Math.min(ms, MAX_DELAY_MS)}ms` });
const cssVars = (vars: Record<`--${string}`, string | number>) => vars as CSSProperties;
const byNumber = (a: FixtureMatchItem, b: FixtureMatchItem) => a.matchNumber - b.matchNumber;
const natural = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });

const courtOf = (m: FixtureMatchItem) => {
  const court = (m.court || "").trim();
  return court && court !== "—" ? court : "Unassigned";
};

const uniqueCourts = (matches: FixtureMatchItem[]) => Array.from(new Set(matches.map(courtOf))).sort(natural);

function groupRounds(matches: FixtureMatchItem[]): { mainRounds: Round[]; extraRounds: Round[] } {
  const grouped = new Map<string, FixtureMatchItem[]>();
  for (const m of matches) {
    const list = grouped.get(m.round);
    if (list) list.push(m);
    else grouped.set(m.round, [m]);
  }
  const rounds = Array.from(grouped, ([name, items], arrival) => ({ name, arrival, items: [...items].sort(byNumber) }));
  const order = (a: (typeof rounds)[number], b: (typeof rounds)[number]) =>
    a.items[0].matchNumber - b.items[0].matchNumber || a.arrival - b.arrival;
  const strip = ({ name, items }: (typeof rounds)[number]): Round => ({ name, items });

  let main = rounds.filter((r) => !EXTRA_ROUND.test(r.name)).sort(order).map(strip);
  let extra = rounds.filter((r) => EXTRA_ROUND.test(r.name)).sort(order).map(strip);
  if (main.length === 0) {
    main = extra;
    extra = [];
  }
  return { mainRounds: main, extraRounds: extra };
}

const currentRoundName = (rounds: Round[]) =>
  (rounds.find((r) => r.items.some((m) => m.status !== "COMPLETED")) ?? rounds[rounds.length - 1])?.name ?? ALL;

function buildUnits(mainRounds: Round[], extraRounds: Round[]): Unit[] {
  const units: Unit[] = [];
  const last = mainRounds.length - 1;
  for (let ri = last; ri >= (mainRounds.length === 1 ? 0 : 1); ri--) {
    const feeders = ri > 0 ? mainRounds[ri - 1].items : [];
    mainRounds[ri].items.forEach((parent, k) => {
      const left = feeders[2 * k];
      const right = feeders[2 * k + 1];
      if (ri > 0 && !left && !right) return;
      units.push({
        key: parent.id,
        parent,
        parentRound: mainRounds[ri].name,
        childRound: ri > 0 ? mainRounds[ri - 1].name : undefined,
        left,
        right,
        hasFeeders: ri > 0,
        isFinal: ri === last && k === 0,
      });
    });
  }
  for (const round of extraRounds) {
    for (const m of round.items) units.push({ key: m.id, parent: m, parentRound: round.name, hasFeeders: false, isFinal: false });
  }
  return units;
}

const unitLabel = (u: Unit | undefined) =>
  !u ? "" : u.hasFeeders || u.isFinal ? `${u.parentRound} · M#${u.parent.matchNumber}` : u.parentRound;

function createFilter({ query, court, status }: Filters) {
  const q = query.trim().toLowerCase();
  return {
    active: q !== "" || court !== ALL || status !== ALL,
    passes: (m: FixtureMatchItem, ignoreCourt = false) =>
      (status === ALL || m.status === status) &&
      (ignoreCourt || court === ALL || courtOf(m) === court) &&
      (!q || [m.team1, m.team2, m.court, m.assignedUmpireName ?? "", String(m.matchNumber)].some((v) => v.toLowerCase().includes(q))),
  };
}

function buildSections(args: {
  mode: Mode;
  rounds: Round[];
  courts: string[];
  matches: FixtureMatchItem[];
  activeRound: string;
  activeCourt: string;
  passes: (m: FixtureMatchItem, ignoreCourt?: boolean) => boolean;
}): Section[] {
  const { mode, rounds, courts, matches, activeRound, activeCourt, passes } = args;
  const section = (key: string, items: FixtureMatchItem[]): Section => ({ key, title: key, items, count: items.length });
  if (mode === "courts") {
    return courts
      .filter((c) => activeCourt === ALL || c === activeCourt)
      .map((c) => section(c, matches.filter((m) => courtOf(m) === c && passes(m, true)).sort(byNumber)))
      .filter((s) => s.count > 0);
  }
  if (mode === "rounds") {
    return rounds
      .filter((r) => activeRound === ALL || r.name === activeRound)
      .map((r) => section(r.name, r.items.filter((m) => passes(m))))
      .filter((s) => s.count > 0);
  }
  return [];
}

function pageSections(sections: Section[], from: number, size: number): Section[] {
  const out: Section[] = [];
  let skip = from;
  let left = size;
  for (const s of sections) {
    if (left <= 0) break;
    if (skip >= s.items.length) {
      skip -= s.items.length;
      continue;
    }
    const items = s.items.slice(skip, skip + left);
    skip = 0;
    left -= items.length;
    out.push({ ...s, items });
  }
  return out;
}

function computeTreeLayout(levels: number, firstRoundCount: number, width: number) {
  const natW = 2 * levels * (COL + LINK) + CENTER;
  const maxHalf = firstRoundCount ? Math.ceil(firstRoundCount / 2) : 1;
  const natH = Math.max(540, maxHalf * SLOT + 48);
  const scale = Math.min(1, Math.max(0, width - 40) / natW);
  return { natW, natH, scale, fits: width > 0 && scale >= MIN_SCALE };
}

type TreeLayout = ReturnType<typeof computeTreeLayout>;

/* ───── Hooks ─────────────────────────────────────────────────────── */

function useElementWidth<T extends HTMLElement>(enabled: boolean) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, [enabled]);

  return [ref, width] as const;
}

function useEscape(onEscape: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onEscape();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onEscape]);
}

/* ───── Trophy ────────────────────────────────────────────────────── */

function TrophyArt({ className = "h-52 w-52" }: { className?: string }) {
  const gold = `gold-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 200 210" className={cx(className, "drop-shadow-[0_12px_30px_rgba(251,191,36,0.6)]")} aria-hidden="true">
      <defs>
        <linearGradient id={gold} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFF3B0" />
          <stop offset=".45" stopColor="#FBBF24" />
          <stop offset="1" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <path d="M52 34H22c0 40 16 62 46 66M148 34h30c0 40-16 62-46 66" fill="none" stroke={`url(#${gold})`} strokeWidth="11" strokeLinecap="round" />
      <path d="M48 20h104v45c0 36-23 62-52 62S48 101 48 65Z" fill={`url(#${gold})`} />
      <path d="M90 124h20l6 40H84Z" fill={`url(#${gold})`} />
      <rect x="66" y="162" width="68" height="14" rx="4" fill={`url(#${gold})`} />
      <rect x="54" y="176" width="92" height="22" rx="6" fill="#7C2D12" />
      <path d="m100 45 8 17 19 2-14 13 4 19-17-10-17 10 4-19-14-13 19-2Z" fill="#FFFBEB" />
      <path d="M62 30v36c0 16 6 29 15 38" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

const RAYS_BASE =
  "pointer-events-none absolute left-1/2 top-1/2 rounded-full [background:repeating-conic-gradient(rgba(251,191,36,.28)_0_9deg,transparent_9deg_22deg)] [mask-image:radial-gradient(closest-side,#000_25%,transparent)] [-webkit-mask-image:radial-gradient(closest-side,#000_25%,transparent)]";

function Rays({ size = "md" }: { size?: "md" | "xl" }) {
  return <span aria-hidden="true" className={cx(RAYS_BASE, ANIM.rays, size === "md" ? "-ml-[130px] -mt-[130px] h-[260px] w-[260px]" : "-ml-80 -mt-80 h-[640px] w-[640px]")} />;
}

function TrophyButton({
  onPlay,
  hasChampion = false,
  className = "h-28 w-28",
}: {
  onPlay: () => void;
  hasChampion?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={hasChampion ? "Play champion celebration" : "Awaiting tournament champion"}
      title={hasChampion ? "Replay champion celebration" : "Champion will be crowned once the Final completes"}
      onClick={() => {
        if (hasChampion) onPlay();
      }}
      className={cx("relative block", hasChampion ? "cursor-pointer" : "cursor-default")}
    >
      <span className={cx("block transition-transform", hasChampion && "hover:scale-110", ANIM.float)}>
        <TrophyArt className={className} />
      </span>
    </button>
  );
}

function TrophyHero({ champion, onPlay }: { champion?: string; onPlay: () => void }) {
  return (
    <div className="relative mx-auto mb-3 flex w-fit max-w-full flex-col items-center">
      <Rays />
      <TrophyButton onPlay={onPlay} hasChampion={Boolean(champion)} />
      {champion ? (
        <p className="relative mt-1 max-w-full truncate text-center text-lg font-black text-slate-900">
          {champion}
        </p>
      ) : (
        <p className="relative mt-1 text-center text-xs font-bold text-slate-500">
          Awaiting Champion
        </p>
      )}
    </div>
  );
}

/* ───── Celebration ───────────────────────────────────────────────── */

const SPARK_ORIGINS = ["-left-[10%] top-[10%]", "left-[92%] top-[22%]", "left-[45%] -top-[14%]"];
const PIECE_W = ["w-2", "w-2.5", "w-3"];
const PIECE_H = ["h-2", "h-2.5", "h-3", "h-3.5"];
const SIDES = [1, -1] as const;

function Celebration({ name, onClose }: { name: string; onClose: () => void }) {
  useEscape(onClose);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Champion: ${name}`}
      onClick={onClose}
      className={cx("fixed inset-0 z-40 flex flex-col items-center justify-center overflow-hidden bg-[#0B141C]/90 p-4 text-center", ANIM.fade)}
    >
      <div className="relative">
        <Rays size="xl" />
        <span aria-hidden="true" className={cx("absolute inset-0 rounded-full border-[3px] border-amber-400", ANIM.ring)} />
        <div className={cx("relative", ANIM.trophyIn)}>
          <div className={ANIM.float}>
            <TrophyArt />
          </div>
        </div>
        {SPARK_ORIGINS.map((origin, f) => (
          <div key={origin} aria-hidden="true" className={cx("absolute", origin)}>
            {Array.from({ length: 10 }, (_, i) => (
              <span
                key={i}
                className={cx("absolute h-[22px] w-1 rounded", ANIM.spark, PARTY_BG[(f + 1) % 5])}
                style={{ ...cssVars({ "--a": `${i * 36}deg` }), ...delay(1100 + f * 450) }}
              />
            ))}
          </div>
        ))}
      </div>

      <p className={cx("relative mt-4 text-sm font-bold text-emerald-300", ANIM.enter)} style={delay(900)}>Champion</p>
      <p className={cx("relative max-w-full break-words text-3xl font-black text-white sm:text-5xl", ANIM.pop)} style={delay(1100)}>{name}</p>
      <button
        type="button"
        autoFocus
        onClick={onClose}
        className={cx("relative mt-6 cursor-pointer rounded-full bg-white px-6 py-2 text-xs font-bold text-slate-900", ANIM.enter)}
        style={delay(1500)}
      >
        Close
      </button>

      {SIDES.map((dir) => (
        <Fragment key={dir}>
          <svg aria-hidden="true" viewBox="0 0 80 80" className={cx("absolute bottom-4 h-24 w-24 origin-bottom", ANIM.cannon, dir === 1 ? "left-2" : "right-2")}>
            <g transform={dir === 1 ? undefined : "translate(80 0) scale(-1 1)"}>
              <path d="M6 74 34 22l26 26Z" fill="#FB7185" />
              <path d="m18 52 12 12M27 35l20 20" stroke="#FBBF24" strokeWidth="6" />
              <ellipse cx="47" cy="35" rx="19" ry="7" transform="rotate(45 47 35)" fill="#FFF3B0" />
            </g>
          </svg>
          {Array.from({ length: 45 }, (_, i) => (
            <span
              key={i}
              aria-hidden="true"
              className={cx(
                "pointer-events-none absolute bottom-20",
                ANIM.shot,
                dir === 1 ? "left-[70px]" : "right-[70px]",
                i % 5 === 0 ? "h-[30px] w-1" : cx(PIECE_W[i % 3], PIECE_H[i % 4]),
                i % 3 === 0 ? "rounded-full" : "rounded-sm",
                PARTY_BG[i % 6],
              )}
              style={{
                ...cssVars({ "--x": `${dir * (6 + ((i * 37) % 55))}vw`, "--y": `${-(18 + ((i * 53) % 65))}vh` }),
                ...delay((i % 9) * 30),
              }}
            />
          ))}
        </Fragment>
      ))}
    </div>
  );
}

/* ───── Match cards ───────────────────────────────────────────────── */

const CalmContext = createContext(false);

interface CardProps extends MatchActions {
  match: FixtureMatchItem;
  accent: Accent;
}

const QR_BUTTON = "inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1";

function ArenaCard({ match: m, accent, onOpenQr, onOpenEdit }: CardProps) {
  const calm = useContext(CalmContext);
  const done = m.status === "COMPLETED";
  const expired = m.qrExpired || done;
  const umpire = m.assignedUmpireName || m.umpireHistory?.[m.umpireHistory.length - 1]?.umpireName;
  const title = `M#${m.matchNumber} · ${courtOf(m)}${m.pointsPerSet ? ` · ${m.pointsPerSet}×${m.bestOfSets || 3}` : ""}`;

  // Pre-match win probability from tournament seeds
  const hasSeeds = typeof m.seed1 === "number" && typeof m.seed2 === "number" && m.seed1 > 0 && m.seed2 > 0;
  const seedDiff = hasSeeds ? (m.seed2 as number) - (m.seed1 as number) : 0;
  const prob1 = hasSeeds ? Math.min(88, Math.max(12, Math.round((1 / (1 + Math.pow(10, -seedDiff * 0.12))) * 100))) : null;
  const isUpset =
    done &&
    hasSeeds &&
    ((m.winner === m.team1 && (m.seed1 as number) - (m.seed2 as number) >= 3) ||
      (m.winner === m.team2 && (m.seed2 as number) - (m.seed1 as number) >= 3));

  const tilt = (e: MouseEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;
    const y = (e.clientY - box.top) / box.height - 0.5;
    e.currentTarget.style.transform = `perspective(700px) rotateY(${x * 18}deg) rotateX(${-y * 18}deg) scale(1.05)`;
  };

  return (
    <div
      className="relative overflow-hidden rounded-[20px] bg-slate-900/10 p-0.5 shadow-[0_10px_24px_-8px_rgba(15,23,42,.25)] transition-transform duration-150 ease-out"
      onMouseMove={tilt}
      onMouseLeave={(e) => (e.currentTarget.style.transform = "")}
    >
      <span
        aria-hidden="true"
        className={cx(
          "absolute left-1/2 top-1/2 -ml-[260px] -mt-[260px] h-[520px] w-[520px]",
          calm ? "bg-[color:var(--c)] opacity-[.55]" : cx(ANIM.orbit, "bg-[image:conic-gradient(transparent_0_70%,var(--c)_88%,transparent)]"),
        )}
        style={cssVars({ "--c": ACCENT_HEX[accent] })}
      />
      <div className="relative space-y-1.5 rounded-[18px] bg-white p-2.5 text-slate-900">
        <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-slate-500">
          <span className="min-w-0 truncate" title={title}>{title}</span>
          <span className="flex items-center gap-1 shrink-0">
            {isUpset && (
              <span className="rounded-full bg-[#FF5A47] px-2 py-0.5 text-[9px] font-black text-white">
                UPSET 🔥
              </span>
            )}
            <span className={cx("shrink-0", m.status === "LIVE" && cx("rounded-full bg-red-500 px-2 text-white", !calm && ANIM.twinkle))}>
              {done ? m.score : m.status}
            </span>
          </span>
        </div>
        {!done && prob1 !== null && (
          <p className="text-[10px] font-bold text-emerald-700">
            Win Predictor: {prob1}% vs {100 - prob1}%
          </p>
        )}
        {m.time && m.time !== "—" && <p className="truncate text-[10px] text-slate-400">{m.time}</p>}
        {umpire && <p className="truncate text-[10px] font-semibold text-emerald-700">Ref: {umpire}</p>}

        <div className="relative space-y-1.5">
          {[
            { name: m.team1, seed: m.seed1 },
            { name: m.team2, seed: m.seed2 },
          ].map((side, i) => (
            <div
              key={i}
              className={cx(
                "flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-black",
                ANIM.enter,
                m.winner === side.name ? "bg-gradient-to-r from-emerald-600 to-emerald-500 text-white" : "border border-slate-200 bg-slate-100 text-slate-900",
              )}
              style={delay(700 + i * 200)}
            >
              <span className="min-w-0 truncate" title={side.name}>{side.name}</span>
              <span className="flex shrink-0 items-center gap-1">
                {side.seed && <span className="opacity-60">#{side.seed}</span>}
                {m.winner === side.name && <Crown className={cx("h-3.5 w-3.5", ANIM.pop)} />}
              </span>
            </div>
          ))}
          <span
            aria-hidden="true"
            className={cx(
              "absolute right-8 top-1/2 -mt-3 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-red-500 text-[9px] font-black text-white",
              !calm && ANIM.vs,
            )}
          >
            VS
          </span>
        </div>

        <div className="flex items-center justify-between pt-1 text-[10px] font-bold">
          <button type="button" onClick={() => onOpenQr(m)} className={cx(QR_BUTTON, expired ? "bg-slate-100 text-slate-400" : "bg-slate-900 text-white hover:bg-emerald-600")}>
            <QrCode className="h-3 w-3" />
            {expired ? "QR Expired" : "Umpire QR"}
          </button>
          <button type="button" onClick={() => onOpenEdit(m)} className="inline-flex cursor-pointer items-center gap-1 text-slate-600 hover:text-red-500">
            <Edit3 className="h-3 w-3" />
            Override
          </button>
        </div>
      </div>
    </div>
  );
}

/* ───── Bracket tree ──────────────────────────────────────────────── */

type Side = 0 | 1;

const half = (items: FixtureMatchItem[], side: Side) => {
  const mid = Math.ceil(items.length / 2);
  return side === 0 ? items.slice(0, mid) : items.slice(mid);
};

function TreeColumn({ name, items, side, depth, onOpenQr, onOpenEdit }: MatchActions & { name: string; items: FixtureMatchItem[]; side: Side; depth: number }) {
  return (
    <div className={cx("flex shrink-0 flex-col", TREE_COL)}>
      <p className="h-8 truncate px-2 text-center text-sm font-black text-slate-700">{name}</p>
      <div className="flex flex-1 flex-col justify-around">
        {items.map((m, i) => (
          <div key={m.id} className={side === 0 ? ANIM.left : ANIM.right} style={delay(depth * 500 + i * 120)}>
            <ArenaCard match={m} accent={side === 0 ? "green" : "red"} onOpenQr={onOpenQr} onOpenEdit={onOpenEdit} />
          </div>
        ))}
      </div>
    </div>
  );
}

function TreeLink({ from, parents, side }: { from: FixtureMatchItem[]; parents: number; side: Side }) {
  const calm = useContext(CalmContext);
  return (
    <div className={cx("shrink-0 self-stretch pt-8", TREE_LINK)}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className={cx("h-full w-full overflow-visible", side === 1 && "-scale-x-100")}>
        {from.map((m, i) => {
          const y = ((i + 0.5) / from.length) * 100;
          const py = ((Math.min(Math.floor(i / 2), parents - 1) + 0.5) / parents) * 100;
          const d = `M0 ${y} H50 V${py} H100`;
          return (
            <g key={m.id} className={cx("fill-none", m.winner ? "stroke-emerald-600" : "stroke-emerald-400")}>
              <path d={d} className="[stroke-opacity:.25] [stroke-width:7] [vector-effect:non-scaling-stroke]" />
              <path d={d} className={cx("[stroke-dasharray:10_12] [stroke-width:3] [vector-effect:non-scaling-stroke]", !calm && ANIM.flow)} />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

interface BracketTreeProps extends MatchActions {
  rounds: Round[];
  extras: FixtureMatchItem[];
  champion?: string;
  layout: TreeLayout;
  onPlay: () => void;
}

function BracketTree({ rounds, extras, champion, layout, onPlay, onOpenQr, onOpenEdit }: BracketTreeProps) {
  const earlier = rounds.slice(0, -1);
  const finalRound = rounds[rounds.length - 1];
  const { natW, natH, scale } = layout;

  const sideParts = (i: number, side: Side) => {
    const from = half(earlier[i].items, side);
    const parents = i === earlier.length - 1 ? 1 : half(earlier[i + 1].items, side).length;
    return { from, parents: Math.max(1, parents) };
  };

  return (
    <div className="relative p-5">
      <div className="mx-auto" style={{ width: Math.round(natW * scale), height: Math.round(natH * scale) }}>
        <div className="flex origin-top-left items-stretch" style={{ width: natW, height: natH, transform: `scale(${scale})` }}>
          {earlier.map((round, i) => {
            const { from, parents } = sideParts(i, 0);
            return (
              <Fragment key={round.name}>
                <TreeColumn name={round.name} items={from} side={0} depth={i} onOpenQr={onOpenQr} onOpenEdit={onOpenEdit} />
                <TreeLink from={from} parents={parents} side={0} />
              </Fragment>
            );
          })}

          <div className={cx("flex shrink-0 flex-col", TREE_CENTER)}>
            <p className="relative z-10 h-8 truncate px-2 text-center text-sm font-black text-amber-600">{finalRound.name}</p>
            <div className="grid flex-1 grid-rows-[1fr_auto_1fr]">
              <div className="flex items-end justify-center pb-3">
                <div className={cx("relative", ANIM.drop)} style={delay(rounds.length * 500)}>
                  <Rays />
                  <TrophyButton onPlay={onPlay} hasChampion={Boolean(champion)} className="h-32 w-32" />
                </div>
              </div>
              <div className={cx("w-full", ANIM.drop)} style={delay(earlier.length * 500)}>
                <ArenaCard match={finalRound.items[0]} accent="ink" onOpenQr={onOpenQr} onOpenEdit={onOpenEdit} />
              </div>
              <div className="flex items-start justify-center pt-3">
                {champion && <p className={cx("max-w-full truncate text-center text-lg font-black", TITLE)}>{champion}</p>}
              </div>
            </div>
          </div>

          {earlier.map((_, k) => {
            const i = earlier.length - 1 - k;
            const { from, parents } = sideParts(i, 1);
            return (
              <Fragment key={earlier[i].name}>
                <TreeLink from={from} parents={parents} side={1} />
                <TreeColumn name={earlier[i].name} items={from} side={1} depth={i} onOpenQr={onOpenQr} onOpenEdit={onOpenEdit} />
              </Fragment>
            );
          })}
        </div>
      </div>

      {extras.length > 0 && (
        <div className="mt-5">
          <h4 className="mb-2 text-center text-sm font-black text-slate-700">Play-offs</h4>
          <div className="mx-auto grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-2">
            {extras.map((m) => (
              <ArenaCard key={m.id} match={m} accent="green" onOpenQr={onOpenQr} onOpenEdit={onOpenEdit} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ───── Small-screen bracket ──────────────────────────────────────── */

function FlowLine({ show, done, reverse = false }: { show: boolean; done: boolean; reverse?: boolean }) {
  const calm = useContext(CalmContext);
  if (!show) return <span aria-hidden="true" />;
  return (
    <svg aria-hidden="true" viewBox="0 0 18 4" preserveAspectRatio="none" className="h-1 w-full overflow-visible">
      <line
        x1={reverse ? 18 : 0}
        x2={reverse ? 0 : 18}
        y1="2"
        y2="2"
        className={cx(
          done ? "stroke-emerald-600" : "stroke-emerald-400",
          "[stroke-dasharray:.1_5.9] [stroke-linecap:round] [stroke-width:4] [vector-effect:non-scaling-stroke]",
          !calm && ANIM.dots,
        )}
      />
    </svg>
  );
}

function FlowLineV({ done }: { done: boolean }) {
  const calm = useContext(CalmContext);
  return (
    <svg aria-hidden="true" viewBox="0 0 4 28" preserveAspectRatio="none" className="mx-auto h-7 w-1 overflow-visible">
      <line
        x1="2"
        x2="2"
        y1="28"
        y2="0"
        className={cx(
          done ? "stroke-emerald-600" : "stroke-emerald-400",
          "[stroke-dasharray:.1_5.9] [stroke-linecap:round] [stroke-width:4] [vector-effect:non-scaling-stroke]",
          !calm && ANIM.dots,
        )}
      />
    </svg>
  );
}

interface StackedBracketProps extends MatchActions {
  unit: Unit;
  stacked: boolean;
  hero?: ReactNode;
}

function StackedBracket({ unit, stacked, hero, onOpenQr, onOpenEdit }: StackedBracketProps) {
  const card = (m: FixtureMatchItem, accent: Accent) => <ArenaCard match={m} accent={accent} onOpenQr={onOpenQr} onOpenEdit={onOpenEdit} />;
  const slot = (m: FixtureMatchItem | undefined, accent: Accent) =>
    m ? card(m, accent) : <div className="rounded-xl border border-dashed border-slate-300 p-2 text-center text-[10px] font-bold text-slate-400">Bye</div>;
  const head = "truncate px-0.5 text-center text-[11px] font-black";
  const note = (
    <p className="text-center text-[11px] font-bold text-emerald-700">
      Winners of the two {unit.childRound} matches play the {unit.parentRound}.
    </p>
  );

  if (!unit.hasFeeders) {
    return (
      <div className="space-y-3">
        {hero}
        <div className="relative mx-auto w-full max-w-[320px]">
          <p className="mb-2 text-center text-sm font-black text-slate-700">{unit.parentRound}</p>
          {card(unit.parent, "green")}
        </div>
      </div>
    );
  }

  if (stacked) {
    return (
      <div className="space-y-3">
        {hero}
        <div className="relative mx-auto w-full max-w-[360px] space-y-3">
          <div>
            <p className={cx(head, "mb-2 text-amber-600")}>{unit.parentRound}</p>
            {card(unit.parent, "ink")}
          </div>
          <FlowLineV done={!!unit.left?.winner && !!unit.right?.winner} />
          <p className={cx(head, "text-slate-700")}>{unit.childRound}</p>
          {slot(unit.left, "green")}
          {slot(unit.right, "red")}
          {note}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {hero}
      <div className={cx("relative grid items-center gap-y-2", STACK_GRID)}>
        <p className={cx(head, "text-slate-700")}>{unit.childRound}</p>
        <span />
        <p className={cx(head, "text-amber-600")}>{unit.parentRound}</p>
        <span />
        <p className={cx(head, "text-slate-700")}>{unit.childRound}</p>

        {slot(unit.left, "green")}
        <FlowLine show={!!unit.left} done={!!unit.left?.winner} />
        {card(unit.parent, "ink")}
        <FlowLine show={!!unit.right} done={!!unit.right?.winner} reverse />
        {slot(unit.right, "red")}
      </div>
      {note}
    </div>
  );
}

/* ───── Controls ──────────────────────────────────────────────────── */

const SELECT = "h-9 w-full cursor-pointer rounded-full border border-[#E2E8E5] bg-white px-3 text-xs font-bold text-slate-700 md:w-auto";
const VIEWS: Array<{ id: ViewMode; label: string }> = [
  { id: "tree", label: "Bracket" },
  { id: "rounds", label: "Rounds" },
  { id: "courts", label: "Courts" },
];
const STATUSES: StatusFilter[] = ["ALL", "LIVE", "UPCOMING", "COMPLETED"];
const statusLabel = (s: StatusFilter) => (s === "ALL" ? "All status" : s.charAt(0) + s.slice(1).toLowerCase());

interface ToolbarProps {
  mode: Mode;
  courts: string[];
  filters: Filters;
  filtersActive: boolean;
  onFilters: (patch: Partial<Filters>) => void;
  onClear: () => void;
  onView: (view: ViewMode) => void;
}

function Toolbar({ mode, courts, filters, filtersActive, onFilters, onClear, onView }: ToolbarProps) {
  const showCourt = courts.length > 1 && mode !== "courts";

  return (
    <div className="relative grid grid-cols-2 gap-2 px-3 pt-4 sm:px-5 md:flex md:flex-wrap md:items-center">
      <div className="col-span-2 flex rounded-full border border-[#E2E8E5] bg-white p-0.5 text-xs font-bold md:col-auto md:inline-flex">
        {VIEWS.map(({ id, label }) => {
          const active = mode === id || (id === "tree" && mode === "stack");
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => onView(id)}
              className={cx(
                "flex-1 cursor-pointer rounded-full px-3.5 py-1.5 md:flex-none",
                active ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900",
              )}
            >
              {label}
            </button>
          );
        })}
      </div>

      <label className="relative col-span-2 min-w-0 md:col-auto md:min-w-[150px] md:flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          aria-label="Search teams, courts or umpires"
          value={filters.query}
          onChange={(e) => onFilters({ query: e.target.value })}
          placeholder="Search team, court, umpire…"
          className="h-9 w-full rounded-full border border-[#E2E8E5] pl-9 pr-3 text-xs"
        />
      </label>

      {showCourt && (
        <Select
          label="Filter by court"
          size="compact"
          value={filters.court}
          onChange={(val) => onFilters({ court: val })}
          options={[
            { value: ALL, label: "All courts" },
            ...courts.map((c) => ({ value: c, label: c })),
          ]}
          className="w-full md:w-36"
        />
      )}

      <Select
        label="Filter by status"
        size="compact"
        value={filters.status}
        onChange={(val) => onFilters({ status: val as StatusFilter })}
        options={STATUSES.map((s) => ({
          value: s,
          label: statusLabel(s),
          dot:
            s === "LIVE"
              ? "bg-red-500"
              : s === "COMPLETED"
                ? "bg-emerald-500"
                : s === "UPCOMING"
                  ? "bg-slate-400"
                  : undefined,
        }))}
        className={cx("w-full md:w-36", !showCourt && "col-span-2 md:col-auto")}
      />

      {filtersActive && (
        <button type="button" onClick={onClear} className="col-span-2 h-9 cursor-pointer rounded-full border border-red-200 px-3 text-xs font-bold text-red-600 md:col-auto">
          Clear
        </button>
      )}
    </div>
  );
}

interface ChipItem {
  id: string;
  text: string;
  live?: boolean;
}

function Chips({ label, items, active, onSelect }: { label: string; items: ChipItem[]; active?: string; onSelect: (id: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label={label}>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={active === item.id}
          onClick={() => onSelect(item.id)}
          className={cx(
            "inline-flex flex-1 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold md:flex-none",
            active === item.id ? "bg-emerald-600 text-white" : "border border-[#E2E8E5] bg-white text-slate-600",
          )}
        >
          {item.text}
          {item.live && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-red-500" />}
        </button>
      ))}
    </div>
  );
}

const PAGER_BUTTON = "cursor-pointer rounded-full border px-4 py-2 transition-colors disabled:cursor-not-allowed";

function Pager({ page, pages, label, onChange }: { page: number; pages: number; label: string; onChange: (page: number) => void }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-2 pt-1 text-xs font-bold">
      <button
        type="button"
        disabled={page === 0}
        onClick={() => onChange(page - 1)}
        className={cx(
          PAGER_BUTTON,
          "border-emerald-600 text-emerald-700 hover:bg-emerald-50",
          "disabled:border-[#E2E8E5] disabled:text-slate-300 disabled:hover:bg-transparent",
        )}
      >
        ‹ Prev
      </button>
      <span className="text-center text-slate-500">
        {label}
        <br />
        <span className="text-[10px]">Page {page + 1} of {pages}</span>
      </span>
      <button
        type="button"
        disabled={page >= pages - 1}
        onClick={() => onChange(page + 1)}
        className={cx(
          PAGER_BUTTON,
          "border-slate-900 bg-slate-900 text-white hover:border-emerald-600 hover:bg-emerald-600",
          "disabled:border-slate-200 disabled:bg-slate-200 disabled:text-slate-400 disabled:hover:border-slate-200 disabled:hover:bg-slate-200",
        )}
      >
        Next ›
      </button>
    </nav>
  );
}

/* ───── List view ─────────────────────────────────────────────────── */

const accentFor = (m: FixtureMatchItem): Accent => (m.status === "LIVE" ? "red" : m.status === "COMPLETED" ? "ink" : "green");

interface ListViewProps extends MatchActions {
  sections: Section[];
  finalRound?: string;
  hero?: ReactNode;
  connectors?: boolean;
}

function ListView({ sections, finalRound, hero, connectors = false, onOpenQr, onOpenEdit }: ListViewProps) {
  if (sections.length === 0) {
    return <p className="rounded-xl bg-slate-100 p-6 text-center text-xs font-bold text-slate-500">No matches found.</p>;
  }

  return (
    <>
      {sections.map((section, index) => {
        const isFinal = section.key === finalRound;
        return (
          <Fragment key={section.key}>
            {connectors && index > 0 && <div aria-hidden="true" className="mx-auto h-5 w-0.5 rounded bg-emerald-400/70" />}
            <section aria-label={section.title}>
              <h4 className={cx("mb-2 flex items-center gap-2 text-sm font-black", isFinal ? "justify-center text-amber-600" : "text-slate-700")}>
                <span className="truncate">{section.title}</span>
                <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">{section.count}</span>
              </h4>
              {isFinal && hero}
              <div className={cx("grid gap-3", isFinal ? "mx-auto max-w-[320px]" : "grid-cols-[repeat(auto-fill,minmax(260px,1fr))]")}>
                {section.items.map((m, i) => (
                  <div key={m.id} className={ANIM.enter} style={delay(Math.min(i * 40, 400))}>
                    <ArenaCard match={m} accent={accentFor(m)} onOpenQr={onOpenQr} onOpenEdit={onOpenEdit} />
                  </div>
                ))}
              </div>
            </section>
          </Fragment>
        );
      })}
    </>
  );
}

/* ───── Arena ─────────────────────────────────────────────────────── */

const NO_FILTERS: Filters = { query: "", court: ALL, status: ALL };
const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

function Arena({ matches, allMatches, onOpenQr, onOpenEdit }: MatchActions & { matches: FixtureMatchItem[]; allMatches?: FixtureMatchItem[] }) {
  const scheduleMatches = allMatches && allMatches.length > 0 ? allMatches : matches;
  const [rootRef, width] = useElementWidth<HTMLDivElement>(matches.length > 0);
  const listRef = useRef<HTMLDivElement>(null);

  const [view, setView] = useState<ViewMode>("tree");
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [roundSel, setRoundSel] = useState(AUTO);
  const [courtSel, setCourtSel] = useState(AUTO);
  const [page, setPage] = useState(0);
  const [party, setParty] = useState(false);

  const { mainRounds, extraRounds } = useMemo(() => groupRounds(matches), [matches]);
  const { mainRounds: scheduleMainRounds, extraRounds: scheduleExtraRounds } = useMemo(
    () => groupRounds(scheduleMatches),
    [scheduleMatches]
  );
  const units = useMemo(() => buildUnits(mainRounds, extraRounds), [mainRounds, extraRounds]);
  const courts = useMemo(() => uniqueCourts(scheduleMatches), [scheduleMatches]);

  const finalRound = mainRounds[mainRounds.length - 1];
  const final = finalRound?.items[0];
  const champion =
    final?.status === "COMPLETED" && final.winner?.trim()
      ? final.winner.trim()
      : undefined;

  useEffect(() => {
    setParty(Boolean(champion));
  }, [champion]);

  const filter = createFilter(filters);
  const layout = computeTreeLayout(mainRounds.length - 1, mainRounds[0]?.items.length ?? 0, width);
  const mode: Mode = view === "tree" ? (filter.active ? "rounds" : layout.fits ? "tree" : "stack") : view;

  useEffect(() => {
    setPage(0);
  }, [filters, roundSel, courtSel, mode]);

  if (!final) return null;

  const allRounds = [...scheduleMainRounds, ...scheduleExtraRounds];
  const activeRound = roundSel !== AUTO ? roundSel : filter.active ? ALL : currentRoundName(scheduleMainRounds);
  const activeCourt = courtSel === AUTO ? courts[0] ?? ALL : courtSel;
  const sections = buildSections({ mode, rounds: allRounds, courts, matches: scheduleMatches, activeRound, activeCourt, passes: filter.passes });

  const listPad = width < 640 ? 24 : 40;
  const columns = Math.max(1, Math.floor((width - 40) / 272));
  const pageSize = columns * (columns === 1 ? 4 : ROWS);
  const total = sections.reduce((n, s) => n + s.count, 0);
  const pages = mode === "stack" ? Math.max(1, units.length) : Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, pages - 1);
  const visible = pageSections(sections, current * pageSize, pageSize);
  const unit = units[current];
  const stacked = Math.floor((width - listPad - 2 * CONN) / 3) < SIDE_BY_SIDE_MIN_PX;
  const rangeLabel = `${current * pageSize + 1}–${Math.min(total, (current + 1) * pageSize)} of ${total}`;

  const goTo = (next: number) => {
    setPage(Math.max(0, next));
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const showView = (next: ViewMode) => {
    if (next === "tree") setFilters(NO_FILTERS);
    setRoundSel(AUTO);
    setView(next);
  };

  const roundChips: ChipItem[] = [{ id: ALL, text: "All rounds" }, ...allRounds.map((r) => ({ id: r.name, text: `${r.name} (${r.items.length})` }))];
  const courtChips: ChipItem[] = [ALL, ...courts].map((c) => {
    const list = scheduleMatches.filter((m) => (c === ALL || courtOf(m) === c) && filter.passes(m, true));
    return { id: c, text: `${c === ALL ? "All courts" : c} (${list.length})`, live: list.some((m) => m.status === "LIVE") };
  });
  const jumpChips: ChipItem[] = Array.from(new Set(units.map((u) => u.parentRound)), (name) => ({ id: name, text: name }));

  const liveCount = scheduleMatches.filter((m) => m.status === "LIVE").length;
  const hero = <TrophyHero champion={champion} onPlay={() => setParty(true)} />;
  const treeExtras = [...finalRound.items.slice(1), ...extraRounds.flatMap((r) => r.items)];

  return (
    <CalmContext.Provider value={matches.length > CALM_AFTER}>
      {party && champion && <Celebration name={champion} onClose={() => setParty(false)} />}

      <div ref={rootRef} className="relative overflow-hidden rounded-3xl border border-[#E2E8E5] bg-white shadow-xs">
        <h3 className={cx("relative px-4 pt-5 text-center text-xl font-black sm:text-2xl", TITLE)}>Road to the Championship</h3>
        <p className="relative mt-1 px-4 text-center text-[11px] font-bold text-slate-500">
          {plural(scheduleMatches.length, "match", "matches")} · {plural(courts.length, "court")} · {plural(allRounds.length, "round")}
          {liveCount > 0 && <span className="ml-2 rounded-full bg-red-500 px-2 py-0.5 text-white">{liveCount} LIVE</span>}
        </p>

        <Toolbar
          mode={mode}
          courts={courts}
          filters={filters}
          filtersActive={filter.active}
          onFilters={(patch) => setFilters((f) => ({ ...f, ...patch }))}
          onClear={() => {
            setFilters(NO_FILTERS);
            setRoundSel(AUTO);
          }}
          onView={showView}
        />

        {width > 0 && mode === "tree" && (
          <BracketTree
            rounds={mainRounds}
            extras={treeExtras}
            champion={champion}
            layout={layout}
            onPlay={() => setParty(true)}
            onOpenQr={onOpenQr}
            onOpenEdit={onOpenEdit}
          />
        )}

        {width > 0 && mode !== "tree" && (
          <div ref={listRef} className="relative scroll-mt-2 space-y-3 p-3 sm:p-5">
            {mode === "rounds" && allRounds.length > 1 && <Chips label="Rounds" items={roundChips} active={activeRound} onSelect={setRoundSel} />}
            {mode === "courts" && courts.length > 1 && <Chips label="Courts" items={courtChips} active={activeCourt} onSelect={setCourtSel} />}
            {mode === "stack" && jumpChips.length > 1 && (
              <Chips label="Rounds" items={jumpChips} active={unit?.parentRound} onSelect={(name) => goTo(units.findIndex((u) => u.parentRound === name))} />
            )}
            {view === "tree" && layout.fits && filter.active && (
              <p className="text-[11px] font-semibold text-slate-500">Showing filtered matches. Press Bracket to return to the tree.</p>
            )}

            {mode === "stack" ? (
              unit && (
                <StackedBracket
                  unit={unit}
                  stacked={stacked}
                  hero={unit.isFinal ? hero : undefined}
                  onOpenQr={onOpenQr}
                  onOpenEdit={onOpenEdit}
                />
              )
            ) : (
              <ListView
                sections={visible}
                finalRound={mode === "rounds" ? finalRound.name : undefined}
                hero={hero}
                connectors={mode === "rounds" && !filter.active && activeRound === ALL}
                onOpenQr={onOpenQr}
                onOpenEdit={onOpenEdit}
              />
            )}

            <Pager page={current} pages={pages} label={mode === "stack" ? unitLabel(unit) : rangeLabel} onChange={goTo} />
          </div>
        )}
      </div>
    </CalmContext.Provider>
  );
}

/* ───── Exported BracketTreeView ──────────────────────────────────── */

export function BracketTreeView({
  matches,
  allMatches,
  onOpenQr,
  onOpenEdit,
}: {
  matches: FixtureMatchItem[];
  allMatches?: FixtureMatchItem[];
  onOpenQr: (m: FixtureMatchItem) => void;
  onOpenEdit: (m: FixtureMatchItem) => void;
}) {
  const [tab, setTab] = useState<"east" | "west">("east");
  const east = useMemo(() => matches.filter((m) => !m.round.startsWith("West")), [matches]);
  const west = useMemo(() => matches.filter((m) => m.round.startsWith("West")), [matches]);

  if (matches.length === 0) return null;

  const active = west.length > 0 && tab === "west" ? "west" : "east";
  const tabs: Array<{ id: "east" | "west"; label: string }> = [
    { id: "east", label: `East · Main Bracket (${east.length})` },
    { id: "west", label: `West · Consolation Bracket (${west.length})` },
  ];

  return (
    <section className="space-y-3">
      <style dangerouslySetInnerHTML={{ __html: KEYFRAMES }} />
      {west.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {tabs.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold ${
                active === id ? "bg-slate-900 text-white" : "border border-[#E2E8E5] bg-white text-slate-600"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <Arena
        key={active}
        matches={active === "west" ? west : east}
        allMatches={allMatches}
        onOpenQr={onOpenQr}
        onOpenEdit={onOpenEdit}
      />
    </section>
  );
}
