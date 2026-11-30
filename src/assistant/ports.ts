import type { Fares } from "../config/profile";
import type { Contact, PlaceName } from "../domain/types";

/** UI-agnostic description of a card. The view layer decides how it looks. */
export type CardTone = "default" | "request" | "danger";
export type CardAction =
  { type: "yesNo" } | { type: "taken" } | { type: "link"; label: string; href: string };

export interface CardModel {
  title: string;
  rows?: ReadonlyArray<readonly [string, string]>;
  body?: string;
  note?: string;
  tone?: CardTone;
  action?: CardAction;
}

/** What the assistant needs from the voice overlay. */
export interface OverlayPort {
  /** Starts a new turn: clears the previous one and shows what the user said, if anything. */
  startTurn(userText?: string): void;
  /** Shows a short progress line while Aasra works inside an app. */
  status(text: string): void;
  thinking(on: boolean): void;
  card(card: CardModel): void;
  /** Shows Aasra's reply as a caption. Speaking is handled separately. */
  caption(text: string): void;
}

export interface Booking {
  driver: string;
  plate: string;
  etaMinutes: number;
}

export type StatusReporter = (text: string) => void;

/**
 * What the assistant needs from the phone. Production: the Android accessibility service.
 * Prototype: simulated app screens. Every method honours the AbortSignal.
 */
export interface PhoneAutomation {
  goHome(): void;
  quoteRide(destination: PlaceName, signal: AbortSignal, status: StatusReporter): Promise<Fares>;
  bookRide(
    destination: PlaceName,
    fare: number,
    signal: AbortSignal,
    status: StatusReporter,
  ): Promise<Booking>;
  playMedia(title: string, signal: AbortSignal, status: StatusReporter): Promise<void>;
  draftMessage(contact: Contact, message: string, signal: AbortSignal, status: StatusReporter): Promise<void>;
  sendMessage(message: string, signal: AbortSignal, status: StatusReporter): Promise<void>;
  placeCall(contact: Contact, signal: AbortSignal, status: StatusReporter): Promise<void>;
  showIncomingSms(sender: string, body: string, signal: AbortSignal, status: StatusReporter): Promise<void>;
  flagScam(): void;
}
