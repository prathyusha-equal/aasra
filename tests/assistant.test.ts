import { beforeEach, describe, expect, it, vi } from "vitest";
import { Assistant } from "../src/assistant/assistant";
import type { CardModel, OverlayPort, PhoneAutomation } from "../src/assistant/ports";
import { RuleBasedIntentParser } from "../src/domain/intentParser";
import type { Lang } from "../src/domain/types";
import { InMemoryFamilyStore } from "../src/services/store/familyStore";

class FakeOverlay implements OverlayPort {
  cards: CardModel[] = [];
  captions: string[] = [];
  startTurn = vi.fn();
  status = vi.fn();
  thinking = vi.fn();
  card(card: CardModel) {
    this.cards.push(card);
  }
  caption(text: string) {
    this.captions.push(text);
  }
}

function fakePhone(): PhoneAutomation {
  return {
    goHome: vi.fn(),
    quoteRide: vi.fn(async () => ({ auto: 112, bike: 68 })),
    bookRide: vi.fn(async () => ({ driver: "Suresh", plate: "TS 09 EA 4321", etaMinutes: 4 })),
    playMedia: vi.fn(async () => undefined),
    draftMessage: vi.fn(async () => undefined),
    sendMessage: vi.fn(async () => undefined),
    placeCall: vi.fn(async () => undefined),
    showIncomingSms: vi.fn(async () => undefined),
    flagScam: vi.fn(),
  };
}

describe("Assistant", () => {
  let overlay: FakeOverlay;
  let phone: PhoneAutomation;
  let store: InMemoryFamilyStore;
  let assistant: Assistant;
  let lang: Lang;
  let speaker: { speak: ReturnType<typeof vi.fn>; cancel: ReturnType<typeof vi.fn>; speaking: boolean };

  beforeEach(() => {
    overlay = new FakeOverlay();
    phone = fakePhone();
    let id = 0;
    store = new InMemoryFamilyStore({ newId: () => `r${++id}` });
    lang = "en";
    speaker = { speak: vi.fn(), cancel: vi.fn(), speaking: false };
    assistant = new Assistant({
      overlay,
      phone,
      store,
      speaker,
      parser: new RuleBasedIntentParser(),
      lang: () => lang,
    });
  });

  it("never books a ride without an explicit yes", async () => {
    await assistant.handle("Book a Rapido to Apollo Hospital");
    expect(phone.quoteRide).toHaveBeenCalled();
    expect(phone.bookRide).not.toHaveBeenCalled();
    expect(assistant.pendingQuestion).toMatchObject({
      kind: "ride",
      destination: "Apollo Hospital",
      fare: 112,
    });

    await assistant.handle("yes");
    expect(phone.bookRide).toHaveBeenCalledWith(
      "Apollo Hospital",
      112,
      expect.any(AbortSignal),
      expect.any(Function),
    );
    expect(store.snapshot().events.at(-1)?.text).toBe("Amma booked an auto to Apollo Hospital");
  });

  it("cancels on no and returns home", async () => {
    await assistant.handle("Book an auto to the temple");
    await assistant.handle("no");
    expect(phone.bookRide).not.toHaveBeenCalled();
    expect(phone.goHome).toHaveBeenCalled();
    expect(assistant.awaitingAnswer).toBe(false);
  });

  it("asks for a destination when none is given", async () => {
    await assistant.handle("Book an auto");
    expect(assistant.pendingQuestion).toEqual({ kind: "rideDestination" });
    await assistant.handle("temple");
    expect(phone.quoteRide).toHaveBeenCalledWith("Temple", expect.any(AbortSignal), expect.any(Function));
  });

  it("re-asks when the answer is neither yes nor no", async () => {
    await assistant.handle("Call Raghu");
    await assistant.handle("hmm");
    expect(overlay.captions.at(-1)).toBe("Please say yes or no.");
    expect(phone.placeCall).not.toHaveBeenCalled();
  });

  it("never gives a dose for health questions and offers the doctor", async () => {
    await assistant.handle("Can I take two sugar tablets?");
    expect(overlay.captions.at(-1)).toContain("Dr. Sharma");
    expect(overlay.captions.join(" ")).not.toMatch(/\d+\s*(mg|tablets? a day)/i);
    expect(assistant.pendingQuestion).toEqual({ kind: "call", contact: "Dr. Sharma" });
  });

  it("asks before sending a WhatsApp message", async () => {
    await assistant.handle("Tell Raghu I have reached");
    expect(phone.sendMessage).not.toHaveBeenCalled();
    await assistant.answer("yes");
    expect(phone.sendMessage).toHaveBeenCalledWith(
      "I have reached",
      expect.any(AbortSignal),
      expect.any(Function),
    );
  });

  it("presents a family cab request and records the user's answer", async () => {
    store.subscribe((s) => assistant.onFamilyUpdate(s));
    const request = store.addRequest({ type: "cab", destination: "Temple", fare: 90 });
    await vi.waitFor(() =>
      expect(assistant.pendingQuestion).toMatchObject({ kind: "ride", request: { id: request.id } }),
    );
    await assistant.handle("no");
    expect(store.snapshot().requests[0]?.status).toBe("declined");
  });

  it("marks a reminder as taken", async () => {
    store.subscribe((s) => assistant.onFamilyUpdate(s));
    store.addRequest({ type: "reminder", medicine: "bp" });
    await assistant.handle("taken");
    expect(store.snapshot().requests[0]?.status).toBe("taken");
  });

  it("ignores family requests after access is removed", async () => {
    store.subscribe((s) => assistant.onFamilyUpdate(s));
    await assistant.handle("Remove Raghu's access");
    store.addRequest({ type: "cab", destination: "Temple", fare: 90 });
    expect(phone.quoteRide).not.toHaveBeenCalled();
    expect(store.snapshot().linked).toBe(false);
  });

  it("warns about scam SMS and alerts family", async () => {
    await assistant.receiveSms("VK-BNKKYC", "Share the OTP to avoid account block");
    expect(phone.flagScam).toHaveBeenCalled();
    expect(overlay.cards.at(-1)?.tone).toBe("danger");
    expect(store.snapshot().events.at(-1)).toMatchObject({ tone: "bad" });
  });

  it("captions in the selected language and gives the speaker an English fallback", async () => {
    lang = "te";
    await assistant.handle("what a lovely day");
    expect(overlay.captions.at(-1)).toBe("క్షమించండి, అర్థం కాలేదు. మళ్ళీ చెప్పండి.");
    expect(speaker.speak).toHaveBeenLastCalledWith({
      text: "క్షమించండి, అర్థం కాలేదు. మళ్ళీ చెప్పండి.",
      lang: "te",
      fallbackText: "Sorry, I didn’t get that. Please say it again.",
    });
  });

  it("does not add a fallback when already speaking English", async () => {
    await assistant.handle("what a lovely day");
    expect(speaker.speak).toHaveBeenLastCalledWith({
      text: "Sorry, I didn’t get that. Please say it again.",
      lang: "en",
      fallbackText: undefined,
    });
  });

  it("treats 'Okay, call Raghu' as a new request, not a yes to the pending ride", async () => {
    await assistant.handle("Book a Rapido to Apollo Hospital");
    await assistant.handle("Okay, call Raghu");
    expect(phone.bookRide).not.toHaveBeenCalled();
    expect(assistant.pendingQuestion).toEqual({ kind: "call", contact: "Raghu" });
  });

  it("switches the ride when she names another place instead of yes", async () => {
    await assistant.handle("Book a Rapido to Apollo Hospital");
    await assistant.handle("No, take me to the temple instead");
    expect(phone.bookRide).not.toHaveBeenCalled();
    expect(assistant.pendingQuestion).toMatchObject({ kind: "ride", destination: "Temple" });
  });

  it("still accepts a yes that repeats the same request", async () => {
    await assistant.handle("Call Raghu");
    await assistant.handle("Yes, call him");
    expect(phone.placeCall).toHaveBeenCalledWith("Raghu", expect.any(AbortSignal), expect.any(Function));
  });

  it("messages the doctor when asked, and doesn't log it to Raghu", async () => {
    await assistant.handle("Message Dr. Sharma that I am feeling better");
    expect(assistant.pendingQuestion).toEqual({
      kind: "message",
      contact: "Dr. Sharma",
      text: "I am feeling better",
    });
    await assistant.answer("yes");
    expect(overlay.captions.at(-1)).toBe("Sent to Dr. Sharma.");
    expect(overlay.cards.at(-1)?.action).toMatchObject({
      type: "link",
      href: expect.stringContaining("wa.me"),
    });
    expect(store.snapshot().events).toHaveLength(0);
  });

  it("never says a message is safe", async () => {
    await assistant.handle("Is this a scam: your parcel is waiting");
    expect(overlay.captions.at(-1)).not.toMatch(/safe/i);
    expect(overlay.captions.at(-1)).toContain("OTP");
  });

  it("stops telling Raghu anything once access is removed", async () => {
    await assistant.handle("Remove Raghu's access");
    const eventsAfterRemoval = store.snapshot().events.length;
    await assistant.receiveSms("VK-BNKKYC", "Share the OTP to avoid account block");
    expect(overlay.captions.at(-1)).not.toContain("Raghu");
    expect(store.snapshot().events).toHaveLength(eventsAfterRemoval);
  });

  it("says something went wrong instead of failing silently", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    phone.quoteRide = vi.fn(async () => {
      throw new Error("app crashed");
    });
    await assistant.handle("Book a Rapido to Apollo Hospital");
    expect(overlay.captions.at(-1)).toBe("Sorry, something went wrong. Please try again.");
    expect(assistant.awaitingAnswer).toBe(false);
  });
});
