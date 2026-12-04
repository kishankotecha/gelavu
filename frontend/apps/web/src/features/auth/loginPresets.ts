import React from "react";
import { Users, BarChart3, Crown, QrCode } from "lucide-react";
import { User } from "@/types";

export type LoginRole = "player" | "host" | "admin" | "umpire";

export const ROLE_CARDS: {
  id: LoginRole;
  title: string;
  subtitle: string;
  mode: "PLAY" | "HOST" | "ADMIN" | "UMPIRE";
  icon: React.ElementType;
}[] = [
  {
    id: "player",
    title: "Player",
    subtitle: "Find events and build my rank",
    mode: "PLAY",
    icon: Users,
  },
  {
    id: "host",
    title: "Host",
    subtitle: "Create and manage tournaments",
    mode: "HOST",
    icon: BarChart3,
  },
  {
    id: "admin",
    title: "Admin / Owner",
    subtitle: "Review, approve & go live",
    mode: "ADMIN",
    icon: Crown,
  },
  {
    id: "umpire",
    title: "Umpire",
    subtitle: "Live court scoring console",
    mode: "UMPIRE",
    icon: QrCode,
  },
];

export const QUICK_USERS: {
  label: string;
  user: User;
  redirect: string;
}[] = [
  {
    label: "Player",
    user: {
      id: "u-player-1",
      name: "Arjun Nair",
      phone: "9876543210",
      role: "PLAYER",
      roles: ["PLAYER"],
      active_mode: "PLAY",
      city: "Bengaluru",
    },
    redirect: "/tournaments",
  },
  {
    label: "Host",
    user: {
      id: "u-host-1",
      name: "Apex Badminton Academy",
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
  {
    label: "Admin / Owner",
    user: {
      id: "u-admin-1",
      name: "Gelavu Owner",
      phone: "9900011122",
      role: "ADMIN",
      roles: ["ADMIN", "HOST", "PLAYER"],
      active_mode: "HOST",
      city: "Bengaluru",
      isKycVerified: true,
    },
    redirect: "/admin",
  },
  {
    label: "Umpire",
    user: {
      id: "u-umpire-1",
      name: "Court Official",
      phone: "9740098765",
      role: "UMPIRE",
      roles: ["UMPIRE", "PLAYER"],
      active_mode: "PLAY",
      city: "Bengaluru",
    },
    redirect: "/umpire",
  },
];
