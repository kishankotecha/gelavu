export const HOST_STEPS = [
  { title: "Activate Host Studio", text: "Pay the one-time ₹999 Host Studio fee, then complete KYC so players can trust the organiser." },
  { title: "Choose the event product", text: "Public Circuit lists the event for online player checkout. Private Room is invite-only and lets you add players yourself after buying a Room Pass." },
  { title: "Create your tournament", text: "Set categories, rules, slots, entry fee, dates and venue. Player-count listing fees are gone." },
  { title: "We review and publish", text: "Once approved, Public Circuit events go live for nearby players. Private Rooms stay off the public catalogue." },
  { title: "Collect entries the right way", text: "Public Circuit players pay online. Private Room hosts add their own roster and collect cash off-platform after the Room Pass is paid." },
  { title: "Set up your event", text: "Generate fixtures and invite your own umpires by email." },
  { title: "Run the day", text: "Your umpires score live. Results, brackets and winner posters update automatically." },
  { title: "Get paid", text: "Public Circuit hosts receive 100% of entry fees after the complaint window. Private Room entry money stays with the host." },
] as const;

export const HOST_STUDIO = {
  name: "Host Studio",
  price: "₹999",
  period: "one-time",
  points: [
    "Verified organiser identity and payout KYC",
    "Create Public Circuit and Private Room events",
    "Draws, live scoring, court QR and winner posters",
    "Required before any tournament can be created",
  ],
} as const;

export const PUBLIC_CIRCUIT = {
  name: "Public Circuit",
  price: "Included",
  period: "with Host Studio",
  points: [
    "Listed on Gelavu discovery for nearby players",
    "Players pay entry plus the Gelavu fee online",
    "Host receives 100% of the entry fee",
    "Host-added cash entries stay locked on this product",
  ],
} as const;

export const PRIVATE_ROOM = {
  name: "Private Room",
  price: "₹1,499",
  period: "per event",
  points: [
    "Invite-only room, like a custom match lobby",
    "Host adds players by hand, Excel or paper scan",
    "Cash and offline collection stay with the host",
    "Full draw, scoring and poster tools after Room Pass",
  ],
} as const;

export const FEATURED = {
  price: "₹1,499",
  points: [
    "Featured spot on the home page and top of the list",
    "One email to opted-in players in your city",
    "Ready-made poster and share kit",
    "Priority in search results",
  ],
} as const;

export const WHO_DOES_WHAT = {
  gelavu: [
    "Public tournament pages and online registrations",
    "Online payments, escrow and refunds on Public Circuit",
    "Private Room access after the Room Pass is paid",
    "Fixtures and live scoring tools",
    "Email updates to your players",
    "Results and winner posters",
  ],
  host: [
    "The venue, courts, turfs and equipment",
    "Your umpires and officials",
    "Rules and fair play on the day",
    "Prize money and presentation",
    "Offline cash collection on Private Room events",
    "Permissions and taxes for your event",
  ],
} as const;

export const HOST_FAQ = [
  {
    q: "Do Box Cricket, Futsal, or other sports cost extra?",
    a: "No. One Host Studio plan (Starter Pass ₹499, Monthly Pro ₹1,999, or Annual Ace ₹14,999) unlocks all 10 sports—Badminton, Pickleball, Padel, Table Tennis, Tennis, Squash, Box Cricket, Futsal, 3x3 Basketball, and Volleyball. On Public Circuit, the player fee stays capped at ₹39 (< ₹500), ₹59 (₹500–₹1,499), or ₹79 (₹1,500+), making team-sport squad entries ultra-affordable.",
  },
  {
    q: "Why is pricing no longer based on player count?",
    a: "A 60-player cap made no sense for academies that grow, and it invited hosts to add cash players off-platform. Gelavu now sells two clean event products: Public Circuit for marketplace play, and Private Room for host-managed offline events.",
  },
  {
    q: "Who pays the entry fee on Public Circuit?",
    a: "Players pay the entry fee plus a small Gelavu fee online. You receive 100% of the entry fees. The Gelavu fee is paid by players.",
  },
  {
    q: "When do I get my Public Circuit money?",
    a: "After your tournament ends and a 48-hour complaint window passes with no open dispute, you are paid within 5 working days.",
  },
  {
    q: "Can I add players myself and collect cash?",
    a: "Yes, on a Private Room. Buy the ₹1,499 Room Pass for that event, add your own roster, and collect cash offline. Public Circuit events keep cash host-adds locked so marketplace fees stay intact.",
  },
  {
    q: "Does a Private Room appear in public listings?",
    a: "No. Private Rooms stay invite-only. Share the room link with your players. Gelavu does not escrow Private Room entry money.",
  },
  {
    q: "Who pays the prize money and venue costs?",
    a: "You do, from your own funds on the day. Public Circuit entry fees arrive after the event, so plan your costs before you list.",
  },
  {
    q: "Who provides umpires?",
    a: "You do. Umpires are appointed and managed by you. Gelavu gives you the scoring tools and an email invite link for each umpire, but we do not recruit, train or certify umpires.",
  },
  {
    q: "What if I have to cancel?",
    a: "Public Circuit players are refunded in full, including the Gelavu fee. Room Pass and Host Studio fees stay with the published product once access is used.",
  },
  {
    q: "What do I need to become a host?",
    a: "Your ID, PAN, a bank account for payouts and proof of your venue or club. Host Studio activation unlocks creation. KYC unlocks Public Circuit escrow payouts.",
  },
] as const;
