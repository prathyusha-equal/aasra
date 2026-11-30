import { describe, expect, it, vi } from "vitest";
import { InMemoryFamilyStore } from "../src/services/store/familyStore";
import { buildTimeline } from "../src/domain/timeline";

function makeStore() {
  let clock = 1000;
  let id = 0;
  return new InMemoryFamilyStore({ now: () => (clock += 1000), newId: () => `id-${++id}` });
}

describe("InMemoryFamilyStore", () => {
  it("notifies subscribers immediately and on every change", () => {
    const store = makeStore();
    const listener = vi.fn();
    store.subscribe(listener);
    store.addRequest({ type: "reminder", medicine: "bp" });
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("creates pending requests and updates their status immutably", () => {
    const store = makeStore();
    const request = store.addRequest({ type: "cab", destination: "Temple", fare: 90 });
    const before = store.snapshot();
    store.updateRequestStatus(request.id, "approved");
    expect(before.requests[0]?.status).toBe("pending");
    expect(store.snapshot().requests[0]?.status).toBe("approved");
  });

  it("gives every listener the latest snapshot when a listener updates state mid-notification", () => {
    const store = makeStore();
    // Like Amma's phone marking a message as read the moment it arrives.
    store.subscribe((s) => {
      const message = s.requests.find((r) => r.type === "message" && r.status === "pending");
      if (message) store.updateRequestStatus(message.id, "read");
    });
    const seen: string[] = [];
    store.subscribe((s) => seen.push(s.requests[0]?.status ?? "none"));
    store.addRequest({ type: "message", text: "Call me tonight" });
    expect(seen.at(-1)).toBe("read");
    expect(store.snapshot().requests[0]?.status).toBe("read");
  });

  it("stops notifying after unsubscribe", () => {
    const store = makeStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    unsubscribe();
    store.setLinked(false);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe("buildTimeline", () => {
  it("shows outcomes newest first, with status labels", () => {
    const store = makeStore();
    const cab = store.addRequest({ type: "cab", destination: "Temple", fare: 90 });
    store.updateRequestStatus(cab.id, "declined");
    store.addEvent("Scam message stopped on Amma’s phone", "bad");
    const items = buildTimeline(store.snapshot());
    expect(items.map((i) => i.text)).toEqual([
      "Scam message stopped on Amma’s phone",
      "Cab to Temple, ₹90, Amma said no",
    ]);
    expect(items[1]?.tone).toBe("bad");
  });
});
