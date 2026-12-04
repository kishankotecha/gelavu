import type {
  LockerPillar,
  LoungeMessage,
  LoungePhrase,
  RespectProfile,
  RespectTag,
  TurfNeighbourhood,
} from "@/types/locker-room";

export const LOCKER_RULE =
  "No open chat. Talk is earned. You can only message people you have actually played with or against — inside a short-lived Lounge that closes after the event. Strangers never get a chat box.";

export const RESPECT_TAGS: RespectTag[] = [
  {
    id: "fair_lines",
    label: "Fair line calls",
    blurb: "Honest edges. No drama at the lines.",
  },
  {
    id: "great_energy",
    label: "Great energy",
    blurb: "Lifts the court without being loud for the sake of it.",
  },
  {
    id: "great_partner",
    label: "Great partner",
    blurb: "Communicates, covers, and makes doubles feel easy.",
  },
  {
    id: "rally_machine",
    label: "Rally machine",
    blurb: "Keeps points alive and raises the level of the match.",
  },
  {
    id: "calm_pressure",
    label: "Calm under pressure",
    blurb: "Steady when it matters — no tilt, no scenes.",
  },
];

export const LOCKER_PILLARS: LockerPillar[] = [
  {
    id: "respect",
    title: "Respect",
    eyebrow: "Build first",
    summary:
      "A second ranking next to Elo. Elo says how good you are. Respect says how good you are to play with.",
    why: "Three taps after a match. Only opponents you played can rate you. Badges unlock after 5 ratings from 3 different players.",
    status: "live",
    href: "/locker-room/respect",
  },
  {
    id: "turf",
    title: "Turf Wars",
    eyebrow: "Hero feature",
    summary:
      "Your neighbourhood vs the city. Verified wins paint the map — Indiranagar vs Koramangala vs HSR.",
    why: "Local pride. People recruit friends from their own area. Crown, share card, later a sponsor prize.",
    status: "live",
    href: "/locker-room/turf",
  },
  {
    id: "lounge",
    title: "The Lounge",
    eyebrow: "Time-boxed",
    summary:
      "Chat only inside a tournament, only with confirmed players and the host. Closes 48 hours after the event.",
    why: "Start with quick phrases. Free text only to actual partners and opponents. No DMs outside.",
    status: "live",
    href: "/locker-room/lounge",
  },
  {
    id: "crews",
    title: "Crews",
    eyebrow: "Invite only",
    summary:
      "Squads of up to 12 with a crest, combined rating, and derby weekends on a crew leaderboard.",
    why: "Join only by invite. Weekly standing email keeps people coming back.",
    status: "later",
    href: "/locker-room#crews",
  },
  {
    id: "chemistry",
    title: "Chemistry",
    eyebrow: "Doubles matching",
    summary:
      "Style profile in, partner suggestions out. One intro card — no conversation until both tap Yes.",
    why: "Pairs that play more together earn a chemistry score hosts can see as dream pairs.",
    status: "later",
    href: "/locker-room#chemistry",
  },
];

export const TURF_NEIGHBOURHOODS: TurfNeighbourhood[] = [
  {
    id: "indiranagar",
    name: "Indiranagar",
    city: "Bengaluru",
    points: 1840,
    players: 62,
    verifiedWins: 118,
    color: "#FF685B",
    crown: true,
    lat: 12.9784,
    lng: 77.6408,
  },
  {
    id: "koramangala",
    name: "Koramangala",
    city: "Bengaluru",
    points: 1620,
    players: 54,
    verifiedWins: 101,
    color: "#3B82F6",
    lat: 12.9352,
    lng: 77.6245,
  },
  {
    id: "hsr",
    name: "HSR Layout",
    city: "Bengaluru",
    points: 1490,
    players: 48,
    verifiedWins: 94,
    color: "#10B981",
    lat: 12.9121,
    lng: 77.6446,
  },
  {
    id: "whitefield",
    name: "Whitefield",
    city: "Bengaluru",
    points: 980,
    players: 31,
    verifiedWins: 61,
    color: "#F59E0B",
    lat: 12.9698,
    lng: 77.7499,
  },
  {
    id: "jayanagar",
    name: "Jayanagar",
    city: "Bengaluru",
    points: 870,
    players: 28,
    verifiedWins: 52,
    color: "#8B5CF6",
    lat: 12.9308,
    lng: 77.5838,
  },
];

export const DEMO_RESPECT_PROFILES: RespectProfile[] = [
  {
    playerId: "p-arjun",
    playerName: "Arjun Mehta",
    neighbourhood: "Indiranagar",
    ratingCount: 14,
    uniqueOpponents: 9,
    badgeUnlocked: true,
    topTags: [
      { id: "fair_lines", count: 8 },
      { id: "great_partner", count: 5 },
      { id: "calm_pressure", count: 4 },
    ],
    elo: 1680,
  },
  {
    playerId: "p-meera",
    playerName: "Meera Iyer",
    neighbourhood: "Koramangala",
    ratingCount: 7,
    uniqueOpponents: 5,
    badgeUnlocked: true,
    topTags: [
      { id: "great_energy", count: 4 },
      { id: "rally_machine", count: 3 },
    ],
    elo: 1540,
  },
  {
    playerId: "p-nikhil",
    playerName: "Nikhil Rao",
    neighbourhood: "HSR Layout",
    ratingCount: 3,
    uniqueOpponents: 2,
    badgeUnlocked: false,
    topTags: [{ id: "great_partner", count: 2 }],
    elo: 1420,
  },
];

export const LOUNGE_PHRASES: LoungePhrase[] = [
  { id: "late10", label: "Running 10 minutes late" },
  { id: "warmup", label: "Need a warm-up partner?" },
  { id: "court2", label: "See you on Court 2" },
  { id: "shuttle", label: "Bringing extra shuttles" },
  { id: "water", label: "Anyone know where water is?" },
  { id: "ready", label: "Ready when you are" },
];

export const DEMO_LOUNGE_MESSAGES: LoungeMessage[] = [
  {
    id: "m1",
    author: "Host · Apex Academy",
    text: "Welcome to Bengaluru Open. Check-in opens at 8:15. Court list drops at 8:40.",
    at: "08:02",
  },
  {
    id: "m2",
    author: "Meera Iyer",
    phraseId: "warmup",
    text: "Need a warm-up partner?",
    at: "08:11",
  },
  {
    id: "m3",
    author: "You",
    phraseId: "ready",
    text: "Ready when you are",
    at: "08:12",
    isYou: true,
  },
];

export const SAFETY_ROWS: Array<{ risk: string; control: string }> = [
  {
    risk: "Strangers contacting players",
    control: "No messaging without a shared, confirmed tournament",
  },
  {
    risk: "Spam and scams",
    control: "Phone numbers and links blocked; rate limits on phrases",
  },
  {
    risk: "Harassment",
    control: "Report + mute; host can remove anyone from the Lounge",
  },
  {
    risk: "Fake accounts",
    control: "Verified email + confirmed registration before social features",
  },
  {
    risk: "Privacy",
    control: "Display names only — no phone or email on profiles",
  },
  {
    risk: "Gaming turf points",
    control: "Only host/umpire-verified results; caps per opponent; walkovers = 0",
  },
];