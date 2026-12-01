import type {
  ActivityEvent,
  EventTone,
  FamilyRequest,
  FamilySnapshot,
  NewFamilyRequest,
  RequestStatus,
} from "../../domain/types";

export type Unsubscribe = () => void;

/**
 * The shared state between the user's phone and the family app.
 * Production: a real-time backend with push. Prototype: in-memory, synced across tabs.
 */
export interface FamilyStore {
  snapshot(): FamilySnapshot;
  subscribe(listener: (snapshot: FamilySnapshot) => void): Unsubscribe;
  addRequest(request: NewFamilyRequest): FamilyRequest;
  updateRequestStatus(id: string, status: RequestStatus): void;
  addEvent(text: string, tone?: EventTone): ActivityEvent;
  setLinked(linked: boolean): void;
  reset(): void;
}

export interface StoreDeps {
  now?: () => number;
  newId?: () => string;
}

const EMPTY: FamilySnapshot = { linked: true, requests: [], events: [] };

export class InMemoryFamilyStore implements FamilyStore {
  protected state: FamilySnapshot = EMPTY;
  private readonly listeners = new Set<(s: FamilySnapshot) => void>();
  private readonly now: () => number;
  private readonly newId: () => string;

  constructor(deps: StoreDeps = {}) {
    this.now = deps.now ?? Date.now;
    this.newId = deps.newId ?? (() => crypto.randomUUID());
  }

  snapshot(): FamilySnapshot {
    return this.state;
  }

  subscribe(listener: (snapshot: FamilySnapshot) => void): Unsubscribe {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  addRequest(request: NewFamilyRequest): FamilyRequest {
    const created = { ...request, id: this.newId(), at: this.now(), status: "pending" } as FamilyRequest;
    this.commit({ ...this.state, requests: [...this.state.requests, created] });
    return created;
  }

  updateRequestStatus(id: string, status: RequestStatus): void {
    const requests = this.state.requests.map((r) => (r.id === id ? { ...r, status } : r));
    this.commit({ ...this.state, requests });
  }

  addEvent(text: string, tone: EventTone = "ok"): ActivityEvent {
    const event: ActivityEvent = { id: this.newId(), at: this.now(), text, tone };
    // Consent: once Amma removes access, nothing new reaches the family app.
    if (!this.state.linked) return event;
    this.commit({ ...this.state, events: [...this.state.events, event] });
    return event;
  }

  setLinked(linked: boolean): void {
    this.commit({ ...this.state, linked });
  }

  reset(): void {
    this.commit(EMPTY);
  }

  private notifying = false;
  private changedWhileNotifying = false;

  /**
   * Replaces state and notifies listeners. Re-entrant safe: if a listener changes state
   * while others are still being notified, every listener is notified again with the
   * latest snapshot, so nobody is left holding a stale one.
   */
  protected replace(next: FamilySnapshot): void {
    this.state = next;
    if (this.notifying) {
      this.changedWhileNotifying = true;
      return;
    }
    this.notifying = true;
    try {
      do {
        this.changedWhileNotifying = false;
        const snapshot = this.state;
        this.listeners.forEach((l) => l(snapshot));
      } while (this.changedWhileNotifying);
    } finally {
      this.notifying = false;
    }
  }

  protected commit(next: FamilySnapshot): void {
    this.replace(next);
  }
}

/**
 * Syncs state across browser tabs with BroadcastChannel, so the user's phone and
 * the family app can be opened side by side on one device, like two real phones.
 */
export class BroadcastFamilyStore extends InMemoryFamilyStore {
  private readonly channel: BroadcastChannel | null;

  constructor(name = "aasra-family", deps: StoreDeps = {}) {
    super(deps);
    this.channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(name);
    this.channel?.addEventListener("message", (e: MessageEvent<FamilySnapshot>) => this.replace(e.data));
  }

  protected override commit(next: FamilySnapshot): void {
    super.commit(next);
    this.channel?.postMessage(next);
  }
}
