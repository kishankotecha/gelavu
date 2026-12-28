export type HostPlanCode = "STARTER_2" | "MONTHLY_PRO" | "ANNUAL_PRO";

export interface HostPlanOption {
  code: HostPlanCode;
  name: string;
  tagline: string;
  price: number;
  listPrice: number;
  savingsBadge: string;
  maxTournaments: number;
  durationDays: number;
  billingCycle: string;
  perEventText: string;
  popular?: boolean;
  features: string[];
}

export const HOST_PLANS: HostPlanOption[] = [
  {
    code: "STARTER_2",
    name: "Starter Pass",
    tagline: "Try hosting up to 2 events",
    price: 499,
    listPrice: 999,
    savingsBadge: "50% OFF",
    maxTournaments: 2,
    durationDays: 30,
    billingCycle: "30 days",
    perEventText: "₹250 / tournament",
    features: [
      "Host up to 2 tournaments max",
      "Live brackets, court QR & AI scoring",
      "Escrow-protected Razorpay payouts",
    ],
  },
  {
    code: "MONTHLY_PRO",
    name: "Monthly Pro",
    tagline: "For active clubs & weekend hosts",
    price: 1999,
    listPrice: 4990,
    savingsBadge: "Save 60%",
    maxTournaments: 10,
    durationDays: 30,
    billingCycle: "per month",
    perEventText: "₹200 / tournament",
    popular: true,
    features: [
      "Host up to 10 tournaments / month",
      "Priority Public Circuit listing",
      "Full player rating & fixture studio",
    ],
  },
  {
    code: "ANNUAL_PRO",
    name: "Annual Ace",
    tagline: "Best value for academies & leagues",
    price: 14999,
    listPrice: 35988,
    savingsBadge: "Best Value · 58% OFF",
    maxTournaments: 120,
    durationDays: 365,
    billingCycle: "per year",
    perEventText: "₹125 / tournament",
    features: [
      "Host up to 120 tournaments / year",
      "Lowest per-event cost (₹125/event)",
      "Year-round multi-court & club ops",
    ],
  },
];
