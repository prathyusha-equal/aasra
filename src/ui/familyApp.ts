import { PROFILE } from "../config/profile";
import type { MedicineId, PlaceName, FamilySnapshot } from "../domain/types";
import { buildTimeline } from "../domain/timeline";
import type { FamilyStore } from "../services/store/familyStore";
import { byId, el } from "./dom";

const FLASH_MS = 1400;

/** Raghu's linked app: send requests, see outcomes, never see message contents. */
export class FamilyApp {
  constructor(private readonly store: FamilyStore) {
    this.bindActions();
    store.subscribe((snapshot) => this.render(snapshot));
  }

  private bindActions(): void {
    const reminder = byId<HTMLButtonElement>("sendRem");
    reminder.addEventListener("click", () => {
      this.store.addRequest({
        type: "reminder",
        medicine: byId<HTMLSelectElement>("med").value as MedicineId,
      });
      flash(reminder, "Reminder sent");
    });

    const cab = byId<HTMLButtonElement>("sendCab");
    cab.addEventListener("click", () => {
      const destination = byId<HTMLSelectElement>("dest").value as PlaceName;
      this.store.addRequest({ type: "cab", destination, fare: PROFILE.places[destination].auto });
      flash(cab, "Request sent");
    });

    const message = byId<HTMLButtonElement>("sendMsg");
    message.addEventListener("click", () => {
      const input = byId<HTMLInputElement>("famMsg");
      this.store.addRequest({ type: "message", text: input.value.trim() || "I’ll call you tonight, Amma." });
      input.value = "";
      flash(message, "Message sent");
    });

    byId("callAmma").addEventListener("click", () => this.store.addEvent("You called Amma"));
    byId("relink").addEventListener("click", () => {
      this.store.setLinked(true);
      this.store.addEvent("Amma linked your app again");
    });

    document.querySelectorAll<HTMLElement>("[data-go]").forEach((trigger) =>
      trigger.addEventListener("click", () => {
        const target = trigger.dataset.go ? document.getElementById(trigger.dataset.go) : null;
        target?.scrollIntoView({ behavior: "smooth", block: "start" });
        const nav = trigger.closest(".bnav");
        nav?.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b === trigger));
      }),
    );
  }

  private render(snapshot: FamilySnapshot): void {
    const linked = snapshot.linked;
    byId("famRemoved").hidden = linked;
    byId("famActions").hidden = !linked;
    setPill(byId("famLink"), linked, "Linked to Amma", "Access removed");
    setPill(byId("userLink"), linked, "Linked with Raghu", "Not linked");

    const list = byId("timeline");
    const items = buildTimeline(snapshot);
    if (!items.length) {
      list.replaceChildren(
        el("li", { class: "empty" }, "Nothing yet today. Send a reminder or a cab request."),
      );
      return;
    }
    list.replaceChildren(
      ...items.map((item) =>
        el(
          "li",
          null,
          el("span", { class: `tdot ${item.tone}` }),
          el(
            "div",
            null,
            el("div", null, item.text),
            el(
              "div",
              { class: "ttime" },
              new Date(item.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
            ),
          ),
        ),
      ),
    );
  }
}

function setPill(pill: HTMLElement, on: boolean, onText: string, offText: string): void {
  pill.classList.toggle("off", !on);
  const label = pill.lastChild;
  if (label) label.textContent = on ? onText : offText;
}

function flash(button: HTMLButtonElement, label: string): void {
  const original = button.textContent;
  button.textContent = label;
  button.disabled = true;
  setTimeout(() => {
    button.textContent = original;
    button.disabled = false;
  }, FLASH_MS);
}
