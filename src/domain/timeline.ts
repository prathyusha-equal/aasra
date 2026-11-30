import { PROFILE } from "../config/profile";
import type { FamilyRequest, FamilySnapshot } from "./types";

export type TimelineTone = "ok" | "wait" | "bad";
export interface TimelineItem {
  at: number;
  text: string;
  tone: TimelineTone;
}

const STATUS_LABEL: Record<FamilyRequest["status"], string> = {
  pending: "waiting for Amma",
  taken: "taken",
  approved: "Amma said yes, booked",
  declined: "Amma said no",
  read: "",
};

function describe(request: FamilyRequest): string {
  switch (request.type) {
    case "reminder":
      return `Reminder: ${PROFILE.medicines[request.medicine].en}`;
    case "cab":
      return `Cab to ${request.destination}, ₹${request.fare}`;
    case "message":
      return `Your message was ${request.status === "read" ? "read aloud" : "sent"}`;
  }
}

/** Builds the family's view of the user's day: outcomes only, newest first. */
export function buildTimeline(snapshot: FamilySnapshot, limit = 30): TimelineItem[] {
  const fromRequests = snapshot.requests.map<TimelineItem>((r) => {
    const label = r.type === "message" ? "" : STATUS_LABEL[r.status];
    const tone: TimelineTone = r.status === "pending" ? "wait" : r.status === "declined" ? "bad" : "ok";
    return { at: r.at, text: label ? `${describe(r)}, ${label}` : describe(r), tone };
  });
  const fromEvents = snapshot.events.map<TimelineItem>((e) => ({ at: e.at, text: e.text, tone: e.tone }));
  return [...fromRequests, ...fromEvents].sort((a, b) => b.at - a.at).slice(0, limit);
}
