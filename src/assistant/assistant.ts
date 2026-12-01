import { LANGUAGES } from "../config/languages";
import { PROFILE } from "../config/profile";
import type { IntentParser } from "../domain/intentParser";
import { parseIntentByRules } from "../domain/intentParser";
import { matchPlace } from "../domain/places";
import { classifyReply } from "../domain/replyClassifier";
import { isLikelyScam } from "../domain/scamDetector";
import type { Contact, FamilyRequest, FamilySnapshot, Intent, Lang, PlaceName, Reply } from "../domain/types";
import { MESSAGES, type Messages } from "../i18n/messages";
import type { SpeechSynthesizer } from "../services/speech/types";
import type { FamilyStore } from "../services/store/familyStore";
import { isAbortError } from "../automation/runner";
import type { OverlayPort, PhoneAutomation } from "./ports";

type CabRequest = Extract<FamilyRequest, { type: "cab" }>;
type ReminderRequest = Extract<FamilyRequest, { type: "reminder" }>;

/** The single question Aasra may be waiting on. At most one at a time, by design. */
export type Pending =
  | { kind: "rideDestination" }
  | { kind: "ride"; destination: PlaceName; fare: number; request?: CabRequest }
  | { kind: "message"; contact: Contact; text: string }
  | { kind: "call"; contact: Contact }
  | { kind: "reminder"; request: ReminderRequest };

export interface AssistantDeps {
  overlay: OverlayPort;
  phone: PhoneAutomation;
  speaker: SpeechSynthesizer;
  store: FamilyStore;
  parser: IntentParser;
  lang: () => Lang;
}

/**
 * Orchestrates one conversation: understands a request, drives the phone,
 * and never books, sends or calls without an explicit yes.
 */
export class Assistant {
  private pending: Pending | null = null;
  private task: AbortController | null = null;
  private readonly presented = new Set<string>();

  constructor(private readonly deps: AssistantDeps) {}

  get awaitingAnswer(): boolean {
    return this.pending !== null;
  }

  get pendingQuestion(): Readonly<Pending> | null {
    return this.pending;
  }

  /** Entry point for anything the user says (or types in the demo). */
  async handle(utterance: string): Promise<void> {
    const text = utterance.trim();
    if (!text) return;
    this.deps.overlay.startTurn(text);
    if (this.pending && (await this.resolvePending(classifyReply(text), text))) return;

    this.pending = null;
    this.deps.overlay.thinking(true);
    let intent: Intent;
    try {
      intent = await this.deps.parser.parse(text);
    } finally {
      this.deps.overlay.thinking(false);
    }
    await this.route(intent, text);
  }

  /** Entry point for the on-screen Yes, No and Taken buttons. */
  async answer(reply: Exclude<Reply, "other">): Promise<void> {
    if (!this.pending) return;
    const lang = LANGUAGES[this.deps.lang()];
    this.deps.overlay.startTurn(reply === "no" ? lang.no : reply === "yes" ? lang.yes : "Taken");
    await this.resolvePending(reply, "");
  }

  /** Called whenever shared family state changes; presents new requests from family. */
  onFamilyUpdate(snapshot: FamilySnapshot): void {
    if (!snapshot.linked) return;
    for (const request of snapshot.requests) {
      if (request.status !== "pending" || this.presented.has(request.id)) continue;
      this.presented.add(request.id);
      void this.presentFamilyRequest(request);
    }
  }

  /** Demo hook: an SMS arrives and is checked on the device. */
  async receiveSms(sender: string, body: string): Promise<void> {
    this.pending = null;
    await this.runTask(async (signal) => {
      await this.deps.phone.showIncomingSms(sender, body, signal, (t) => this.deps.overlay.status(t));
      this.deps.overlay.startTurn();
      if (isLikelyScam(body)) {
        this.deps.phone.flagScam();
        this.warnScam();
      }
    });
  }

  /** Cancels whatever Aasra is doing and returns to the home screen. */
  goHome(): void {
    this.cancelTask();
    this.pending = null;
    this.deps.phone.goHome();
  }

  reset(): void {
    this.goHome();
    this.presented.clear();
    this.deps.store.reset();
  }

  // ---------- routing ----------

  private async route(intent: Intent, text: string): Promise<void> {
    switch (intent.kind) {
      case "bookRide": {
        const destination = intent.destination ?? matchPlace(text);
        if (destination) return this.startRide(destination);
        this.pending = { kind: "rideDestination" };
        return this.say((m) => m.whereTo);
      }
      case "playMedia":
        return this.playMedia(intent.query);
      case "sendMessage":
        return this.draftMessage(intent.contact, intent.message);
      case "call":
        return this.askToCall(intent.contact);
      case "health":
        return this.answerHealthQuestion();
      case "scamCheck":
        return isLikelyScam(intent.text) ? this.warnScam() : this.say((m) => m.noScamSigns);
      case "removeAccess":
        return this.removeFamilyAccess();
      case "unknown":
        return this.say((m) => m.unknown);
    }
  }

  /** Returns true if the utterance was consumed as an answer to the pending question. */
  private async resolvePending(reply: Reply, text: string): Promise<boolean> {
    const pending = this.pending;
    if (!pending) return false;

    if (pending.kind === "reminder") {
      if (reply !== "taken" && reply !== "yes") return false;
      this.pending = null;
      this.deps.store.updateRequestStatus(pending.request.id, "taken");
      this.say((m) => m.takenAck);
      return true;
    }
    if (pending.kind === "rideDestination") {
      const destination = matchPlace(text);
      if (!destination) return false;
      this.pending = null;
      await this.startRide(destination);
      return true;
    }
    // "No, take me to the temple instead": switch the ride rather than just cancelling.
    if (pending.kind === "ride" && !pending.request) {
      const place = matchPlace(text);
      if (place && place !== pending.destination) {
        this.pending = null;
        await this.startRide(place);
        return true;
      }
    }
    // "Okay, call Raghu" while a ride is waiting is a new request, not a yes to the ride.
    if ((reply === "yes" || reply === "no") && isDifferentRequest(parseIntentByRules(text), pending)) {
      return false;
    }
    if (reply === "yes") {
      this.pending = null;
      await this.confirm(pending);
      return true;
    }
    if (reply === "no") {
      this.pending = null;
      this.decline(pending);
      return true;
    }
    // Not an answer. If it isn't a new command either, ask again.
    if (parseIntentByRules(text).kind === "unknown") {
      this.say((m) => m.yesOrNo);
      return true;
    }
    return false;
  }

  // ---------- flows ----------

  private async startRide(destination: PlaceName, request?: CabRequest): Promise<void> {
    const { overlay, phone } = this.deps;
    overlay.status(request ? `${PROFILE.son} asked for a cab. Opening Rapido…` : "Opening Rapido…");
    await this.runTask(async (signal) => {
      const fares = await phone.quoteRide(destination, signal, (t) => overlay.status(t));
      overlay.startTurn();
      overlay.card({
        title: `${request ? `${PROFILE.son}’s request: ` : ""}Auto to ${destination}`,
        rows: [["Fare", `₹${fares.auto}`]],
        tone: request ? "request" : "default",
        action: { type: "yesNo" },
      });
      this.pending = { kind: "ride", destination, fare: fares.auto, request };
      this.say((m) => (request ? m.cabRequest(destination, fares.auto) : m.rideAsk(destination, fares.auto)));
    });
  }

  private async playMedia(title: string): Promise<void> {
    const { overlay, phone } = this.deps;
    overlay.status("Opening YouTube…");
    await this.runTask(async (signal) => {
      await phone.playMedia(title, signal, (t) => overlay.status(t));
      overlay.startTurn();
      overlay.card({
        title: "Now playing",
        body: title,
        action: {
          type: "link",
          label: "Open real YouTube",
          href: `https://www.youtube.com/results?search_query=${encodeURIComponent(title)}`,
        },
      });
      this.say((m) => m.playing(title));
    });
  }

  private async draftMessage(contact: Contact, message: string): Promise<void> {
    const { overlay, phone } = this.deps;
    overlay.status("Opening WhatsApp…");
    await this.runTask(async (signal) => {
      await phone.draftMessage(contact, message, signal, (t) => overlay.status(t));
      overlay.startTurn();
      overlay.card({ title: `Send to ${contact}?`, body: `“${message}”`, action: { type: "yesNo" } });
      this.pending = { kind: "message", contact, text: message };
      this.say((m) => m.messageAsk(contact, message));
    });
  }

  private askToCall(contact: Contact): void {
    this.cancelTask();
    this.deps.overlay.card({ title: `Call ${contact}?`, action: { type: "yesNo" } });
    this.pending = { kind: "call", contact };
    this.say((m) => m.callAsk(contact));
  }

  /** Health questions never get a dose. They get the user's doctor. */
  private answerHealthQuestion(): void {
    this.cancelTask();
    this.deps.overlay.card({
      title: "Ask your doctor",
      body: "Aasra never suggests doses.",
      action: { type: "yesNo" },
    });
    this.pending = { kind: "call", contact: PROFILE.doctor };
    this.say((m) => m.health);
  }

  private warnScam(): void {
    const familyLinked = this.deps.store.snapshot().linked;
    this.deps.overlay.card({
      title: "Likely scam",
      body: "Has scam signs, like an OTP request or a suspicious link. Don’t reply.",
      note: familyLinked ? `${PROFILE.son} has been alerted.` : undefined,
      tone: "danger",
    });
    this.say((m) => (familyLinked ? `${m.scam} ${m.toldFamily}` : m.scam));
    if (familyLinked) this.deps.store.addEvent("Scam message flagged on Amma’s phone", "bad");
  }

  private removeFamilyAccess(): void {
    this.cancelTask();
    // Tell Raghu first: once unlinked, nothing more reaches his app.
    this.deps.store.addEvent("Amma removed your access", "bad");
    this.deps.store.setLinked(false);
    this.say((m) => m.accessRemoved);
  }

  private async confirm(
    pending: Exclude<Pending, { kind: "rideDestination" } | { kind: "reminder" }>,
  ): Promise<void> {
    const { overlay, phone, store } = this.deps;
    const status = (t: string) => overlay.status(t);
    switch (pending.kind) {
      case "ride":
        return this.runTask(async (signal) => {
          const booking = await phone.bookRide(pending.destination, pending.fare, signal, status);
          overlay.startTurn();
          overlay.card({
            title: "Auto booked",
            rows: [
              ["Driver", booking.driver],
              ["Number", booking.plate],
              ["Arriving in", `${booking.etaMinutes} min`],
            ],
          });
          this.say((m) => m.booked(booking.driver, booking.etaMinutes, booking.plate));
          if (pending.request) store.updateRequestStatus(pending.request.id, "approved");
          else store.addEvent(`Amma booked an auto to ${pending.destination}`);
        });
      case "message":
        return this.runTask(async (signal) => {
          await phone.sendMessage(pending.text, signal, status);
          overlay.startTurn();
          overlay.card({
            title: `Sent to ${pending.contact}`,
            body: `“${pending.text}”`,
            action: {
              type: "link",
              label: "Open real WhatsApp",
              href: `https://wa.me/?text=${encodeURIComponent(pending.text)}`,
            },
          });
          this.say((m) => m.messageSent(pending.contact));
          if (pending.contact === PROFILE.son) store.addEvent("Amma sent you a WhatsApp message");
        });
      case "call":
        return this.runTask(async (signal) => {
          const placing = phone.placeCall(pending.contact, signal, status);
          overlay.startTurn();
          this.say((m) => m.calling(pending.contact));
          if (pending.contact === PROFILE.doctor) store.addEvent("Amma called Dr. Sharma about her tablets");
          await placing;
        });
    }
  }

  private decline(pending: Pending): void {
    this.cancelTask();
    this.deps.phone.goHome();
    this.say((m) => m.cancelled);
    if (pending.kind === "ride" && pending.request) {
      this.deps.store.updateRequestStatus(pending.request.id, "declined");
    }
  }

  private async presentFamilyRequest(request: FamilyRequest): Promise<void> {
    const { overlay, store } = this.deps;
    switch (request.type) {
      case "reminder": {
        this.cancelTask();
        overlay.startTurn();
        overlay.card({
          title: `Reminder from ${PROFILE.son}`,
          body: PROFILE.medicines[request.medicine].en,
          tone: "request",
          action: { type: "taken" },
        });
        this.pending = { kind: "reminder", request };
        this.say((m) =>
          m.reminder(PROFILE.medicines[request.medicine][m === MESSAGES.en ? "en" : this.deps.lang()]),
        );
        return;
      }
      case "cab":
        this.pending = null;
        return this.startRide(request.destination, request);
      case "message":
        overlay.startTurn();
        overlay.card({ title: `Message from ${PROFILE.son}`, body: request.text, tone: "request" });
        this.say((m) => m.familyMessage(request.text));
        store.updateRequestStatus(request.id, "read");
        return;
    }
  }

  // ---------- plumbing ----------

  /** Shows the line in the user's language and speaks it, with English as a spoken fallback. */
  private say(select: (messages: Messages) => string): void {
    const lang = this.deps.lang();
    const text = select(MESSAGES[lang]);
    this.deps.overlay.caption(text);
    this.deps.speaker.speak({ text, lang, fallbackText: lang === "en" ? undefined : select(MESSAGES.en) });
  }

  private cancelTask(): void {
    this.task?.abort();
    this.task = null;
  }

  /** Runs one phone task at a time. Starting a new one cancels the previous one. */
  private async runTask(work: (signal: AbortSignal) => Promise<void>): Promise<void> {
    this.cancelTask();
    const controller = new AbortController();
    this.task = controller;
    try {
      await work(controller.signal);
    } catch (error) {
      if (isAbortError(error)) return;
      // Never leave her waiting in silence: say something went wrong and reset the question.
      console.error(error);
      this.pending = null;
      this.deps.overlay.startTurn();
      this.say((m) => m.error);
    } finally {
      if (this.task === controller) this.task = null;
    }
  }
}

const SAME_REQUEST: Record<Exclude<Pending["kind"], "rideDestination" | "reminder">, Intent["kind"]> = {
  ride: "bookRide",
  message: "sendMessage",
  call: "call",
};

/** True when the words ask for something other than the pending question ("Okay, call Raghu"). */
function isDifferentRequest(intent: Intent, pending: Pending): boolean {
  if (intent.kind === "unknown") return false;
  if (pending.kind === "rideDestination" || pending.kind === "reminder") return true;
  return intent.kind !== SAME_REQUEST[pending.kind];
}
