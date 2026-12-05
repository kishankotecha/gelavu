import React from "react";
import { Trophy, Building2 } from "lucide-react";
import { User } from "@/types";

export type PublicLoginRole = "player" | "host";
export type LoginRole = PublicLoginRole | "admin" | "umpire";

export interface PublicRoleCard {
  id: PublicLoginRole;
  title: string;
  subtitle: string;
  mode: "PLAY" | "HOST";
  icon: React.ElementType;
  badge: string;
}

export const PUBLIC_ROLE_CARDS: PublicRoleCard[] = [
  {
    id: "player",
    title: "Player",
    subtitle: "Join tournaments, track rankings & live scores",
    mode: "PLAY",
    icon: Trophy,
    badge: "Compete",
  },
  {
    id: "host",
    title: "Host",
    subtitle: "Create events, manage draws, courts & payouts",
    mode: "HOST",
    icon: Building2,
    badge: "Organize",
  },
];

export const PUBLIC_QUICK_USERS: {
  id: PublicLoginRole;
  label: string;
  user: User;
  redirect: string;
}[] = [
  {
    id: "player",
    label: "Demo Player",
    user: {
      id: "u-player-1",
      name: "Arjun Nair",
      email: "arjun.nair@gmail.com",
      phone: "9876543210",
      role: "PLAYER",
      roles: ["PLAYER"],
      active_mode: "PLAY",
      city: "Bengaluru",
    },
    redirect: "/tournaments",
  },
  {
    id: "host",
    label: "Demo Host",
    user: {
      id: "u-host-1",
      name: "Apex Badminton Academy",
      email: "apex.academy@gmail.com",
      organizationName: "Apex Badminton Academy",
      phone: "9845012345",
      role: "HOST",
      roles: ["PLAYER", "HOST"],
      active_mode: "HOST",
      city: "Bengaluru",
      isKycVerified: true,
    },
    redirect: "/host",
  },
];

export const ADMIN_OWNER_PRESET: {
  label: string;
  user: User;
  redirect: string;
} = {
  label: "Product Owner",
  user: {
    id: "u-admin-1",
    name: "Kishan (Product Owner)",
    email: "kishan@gelavu.in",
    phone: "9900011122",
    role: "ADMIN",
    roles: ["ADMIN", "HOST", "PLAYER"],
    active_mode: "HOST",
    city: "Bengaluru",
    isKycVerified: true,
  },
  redirect: "/admin",
};
