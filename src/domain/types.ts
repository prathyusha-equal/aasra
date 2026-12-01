/** Languages Aasra speaks in this prototype. */
export type Lang = "te" | "hi" | "en";

export type PlaceName = "Apollo Hospital" | "Temple" | "Home";
export type Contact = "Raghu" | "Dr. Sharma";
export type MedicineId = "bp" | "sugar";

/** What the user wants, as understood from a single utterance. */
export type Intent =
  | { kind: "bookRide"; destination: PlaceName | null }
  | { kind: "playMedia"; query: string }
  | { kind: "sendMessage"; contact: Contact; message: string }
  | { kind: "call"; contact: Contact }
  | { kind: "health" }
  | { kind: "scamCheck"; text: string }
  | { kind: "removeAccess" }
  | { kind: "unknown" };

/** How the user answered a pending question. */
export type Reply = "yes" | "no" | "taken" | "other";

export type RequestStatus = "pending" | "taken" | "approved" | "declined" | "read";

/** Something a family member asked for, delivered to the user's phone. */
export type FamilyRequest =
  | { id: string; at: number; status: RequestStatus; type: "reminder"; medicine: MedicineId }
  | { id: string; at: number; status: RequestStatus; type: "cab"; destination: PlaceName; fare: number }
  | { id: string; at: number; status: RequestStatus; type: "message"; text: string };

export type NewFamilyRequest =
  | { type: "reminder"; medicine: MedicineId }
  | { type: "cab"; destination: PlaceName; fare: number }
  | { type: "message"; text: string };

export type EventTone = "ok" | "bad";

/** An outcome the family can see. Never contains the user's message contents. */
export interface ActivityEvent {
  id: string;
  at: number;
  text: string;
  tone: EventTone;
}

export interface FamilySnapshot {
  linked: boolean;
  requests: readonly FamilyRequest[];
  events: readonly ActivityEvent[];
}
