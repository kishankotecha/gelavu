"use client";

import React, { useState } from "react";
import { GelavuLanding } from "@/features/home/GelavuLanding";
import { JoinModal } from "@/components/common/JoinModal";

export default function HomePage() {
  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [joinModalRole, setJoinModalRole] = useState<"player" | "host">("player");

  const handleOpenJoin = (role: "player" | "host" = "player") => {
    setJoinModalRole(role);
    setJoinModalOpen(true);
  };

  return (
    <div className="w-full overflow-x-clip flex flex-col font-sans bg-[#06070a]">
      <GelavuLanding onOpenJoin={handleOpenJoin} />

      {/* Interactive Join / Login Modal */}
      <JoinModal
        isOpen={joinModalOpen}
        onClose={() => setJoinModalOpen(false)}
        defaultRole={joinModalRole}
      />
    </div>
  );
}
