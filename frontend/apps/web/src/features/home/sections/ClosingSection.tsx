import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { supportApi } from "@/lib/api";

interface ClosingSectionProps {
  onOpenJoin: (role: "player" | "host") => void;
}

export function ClosingSection({ onOpenJoin }: ClosingSectionProps) {
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactClub, setContactClub] = useState("");
  const [contactMsg, setContactMsg] = useState("");
  const [contactSent, setContactSent] = useState("");

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contactEmail)) {
      setContactSent("Please enter your name and a valid email.");
      return;
    }
    const hasToken =
      typeof window !== "undefined" && Boolean(localStorage.getItem("gelavu_auth_token"));
    if (hasToken) {
      const res = await supportApi.createTicket({
        roleSource: "HOST",
        targetChannel: "GELAVU_SUPPORT",
        category: "HOST_ONBOARDING",
        subject: `Host Onboarding: ${contactClub.trim() || contactName.trim()}`,
        message: `Name: ${contactName.trim()}\nEmail: ${contactEmail.trim()}\nClub: ${contactClub.trim() || "N/A"}\nEvent details: ${contactMsg.trim() || "N/A"}`,
      });
      if (!res.ok) {
        setContactSent(res.error || "Could not submit right now. Please try again.");
        return;
      }
    }
    setContactSent("Thanks — our tournament ops team will reach out directly.");
    setContactName("");
    setContactEmail("");
    setContactClub("");
    setContactMsg("");
  };

  return (
    <section id="contact" className="nh-closing" data-morph="10">
      <div className="nh-container">
        <div className="nh-closing-grid">
          <div>
            <h2 data-flex="70,700,100,760">
              <span className="nh-silver">Host your next</span>
              <br />
              tournament.
            </h2>
            <p className="nh-lede nh-closing-sub">
              Join India&apos;s fastest-growing sports circuit. Launch your Host Studio or claim
              your Player Locker Room.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onOpenJoin("player")}
                className="nh-btn nh-btn-primary"
              >
                Join as Player
                <ArrowRight size={16} />
              </button>
              <button
                type="button"
                onClick={() => onOpenJoin("host")}
                className="nh-btn nh-btn-ghost"
              >
                Activate Host Studio
              </button>
            </div>
          </div>

          <form className="nh-closing-form" onSubmit={handleContactSubmit}>
            <input
              type="text"
              placeholder="Your name"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
            />
            <input
              type="email"
              placeholder="Email address"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
            />
            <input
              type="text"
              placeholder="Academy or club name"
              value={contactClub}
              onChange={(e) => setContactClub(e.target.value)}
            />
            <textarea
              placeholder="Tell us about your upcoming event"
              value={contactMsg}
              onChange={(e) => setContactMsg(e.target.value)}
            />
            <button type="submit" className="nh-closing-submit">
              Request Host Onboarding
              <ArrowRight size={16} />
            </button>
            <div className="nh-sent">{contactSent}</div>
          </form>
        </div>
      </div>
    </section>
  );
}
