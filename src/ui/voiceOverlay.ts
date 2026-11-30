import { LANGUAGES } from "../config/languages";
import type { Lang, Reply } from "../domain/types";
import type { CardModel, OverlayPort } from "../assistant/ports";
import { el } from "./dom";

export interface OverlayHooks {
  lang(): Lang;
  /** True while Aasra is waiting for an answer or listening; the overlay stays open. */
  isBusy(): boolean;
  onAnswer(reply: Exclude<Reply, "other">): void;
  onOpenChange(open: boolean): void;
  onLayoutChange(): void;
}

const AUTO_CLOSE_MS = 9000;

/**
 * The compact voice overlay: a status pill while Aasra works, captions and a single
 * card per turn otherwise. No chat history, no keyboard: voice first.
 */
export class VoiceOverlay implements OverlayPort {
  private closeTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly root: HTMLElement,
    private readonly live: HTMLElement,
    private readonly turn: HTMLElement,
    private readonly hooks: OverlayHooks,
  ) {}

  get isOpen(): boolean {
    return this.root.classList.contains("open");
  }

  open(): void {
    if (!this.isOpen) {
      this.root.classList.add("open");
      this.root.setAttribute("aria-hidden", "false");
      this.hooks.onOpenChange(true);
    }
    this.layoutChanged();
  }

  close(): void {
    clearTimeout(this.closeTimer);
    this.root.classList.remove("open", "mini", "note");
    this.root.setAttribute("aria-hidden", "true");
    this.hooks.onOpenChange(false);
    this.layoutChanged();
  }

  // ---------- OverlayPort ----------

  /**
   * Starts a new turn. What the user said shows in a small pill at the top;
   * the bottom sheet only opens once there's a card to act on.
   */
  startTurn(userText?: string): void {
    this.turn.replaceChildren();
    if (userText) this.pill(`“${userText}”`);
  }

  status(text: string): void {
    this.root.classList.remove("note");
    this.setMini(true);
    this.live.textContent = text;
    this.open();
  }

  thinking(on: boolean): void {
    if (on) this.pill("…");
  }

  card(model: CardModel): void {
    this.root.classList.remove("note");
    this.setMini(false);
    this.live.textContent = "";
    this.append(this.renderCard(model));
  }

  /** Captions join the sheet when a card is showing; otherwise they stay in the pill. */
  caption(text: string): void {
    if (this.hasCard) this.append(el("div", { class: "msg aasra" }, text));
    else this.pill(text);
  }

  // ---------- listening state ----------

  setListening(on: boolean, hold: boolean): void {
    this.root.classList.toggle("listening", on);
    if (on) {
      // Answering a card keeps the sheet; a fresh request listens in the pill.
      if (!this.hasCard) {
        this.root.classList.remove("note");
        this.setMini(true);
      }
      this.open();
      clearTimeout(this.closeTimer);
      this.live.textContent = hold ? "Listening… release to send" : "Listening… tap again to send";
    } else if (!this.turn.childElementCount) {
      this.live.textContent = "";
    }
  }

  showTranscript(text: string): void {
    this.live.textContent = text;
  }

  hint(text: string): void {
    this.pill(text);
  }

  clearTurn(): void {
    this.turn.replaceChildren();
  }

  // ---------- internals ----------

  private get hasCard(): boolean {
    return this.turn.querySelector(".card") !== null;
  }

  /** A short, self-closing message in the top pill. */
  private pill(text: string): void {
    this.root.classList.add("note");
    this.setMini(true);
    this.live.textContent = text;
    this.open();
    this.scheduleClose();
  }

  private append(node: HTMLElement): void {
    this.open();
    this.turn.append(node);
    this.turn.scrollTop = this.turn.scrollHeight;
    this.scheduleClose();
    this.layoutChanged();
  }

  private setMini(mini: boolean): void {
    this.root.classList.toggle("mini", mini);
    this.layoutChanged();
  }

  private layoutChanged(): void {
    requestAnimationFrame(() => this.hooks.onLayoutChange());
  }

  private scheduleClose(): void {
    clearTimeout(this.closeTimer);
    this.closeTimer = setTimeout(() => {
      const workingInApp = this.root.classList.contains("mini") && !this.root.classList.contains("note");
      const busy = this.hooks.isBusy() || workingInApp;
      if (busy) this.scheduleClose();
      else this.close();
    }, AUTO_CLOSE_MS);
  }

  private renderCard(model: CardModel): HTMLElement {
    const tone = model.tone === "request" ? " request" : model.tone === "danger" ? " scam" : "";
    const card = el("div", { class: `card${tone}` }, el("h3", null, model.title));
    for (const [label, value] of model.rows ?? []) {
      card.append(el("div", { class: "row" }, el("span", null, label), el("span", null, value)));
    }
    if (model.body) card.append(el("p", null, model.body));
    if (model.note) card.append(el("p", { class: "empty" }, model.note));
    const action = model.action;
    if (action?.type === "yesNo") card.append(this.yesNoButtons(card));
    if (action?.type === "taken")
      card.append(this.button("Taken", "btn full", () => this.answer(card, "taken")));
    if (action?.type === "link") {
      card.append(
        el(
          "a",
          { class: "btn ghost full", href: action.href, target: "_blank", rel: "noopener" },
          action.label,
        ),
      );
    }
    return card;
  }

  /** Large buttons in the user's language, with English underneath. */
  private yesNoButtons(card: HTMLElement): HTMLElement {
    const lang = this.hooks.lang();
    const words = LANGUAGES[lang];
    const label = (word: string, english: string) =>
      lang === "en" ? [word] : [word, el("small", null, english)];
    return el(
      "div",
      { class: "yn" },
      this.button(label(words.yes, "Yes"), "btn", () => this.answer(card, "yes")),
      this.button(label(words.no, "No"), "btn ghost", () => this.answer(card, "no")),
    );
  }

  private button(
    content: Array<string | Node> | string,
    className: string,
    onClick: () => void,
  ): HTMLButtonElement {
    const b = el(
      "button",
      { class: className, type: "button" },
      ...(Array.isArray(content) ? content : [content]),
    );
    b.addEventListener("click", onClick);
    return b;
  }

  private answer(card: HTMLElement, reply: Exclude<Reply, "other">): void {
    card.querySelectorAll("button").forEach((b) => (b.disabled = true));
    this.hooks.onAnswer(reply);
  }
}
