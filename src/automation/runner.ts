import { el } from "../ui/dom";

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

function abortIfNeeded(signal: AbortSignal): void {
  if (signal.aborted) throw new DOMException("Task cancelled", "AbortError");
}

/**
 * Low-level, cancellable "hands" for the simulated phone: waits, visible taps and typing.
 * Each method rejects with AbortError as soon as its signal is aborted.
 */
export class AutomationRunner {
  private readonly speed: number;

  constructor(
    private readonly screen: HTMLElement,
    reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false,
  ) {
    this.speed = reducedMotion ? 0.4 : 1;
  }

  sleep(ms: number, signal: AbortSignal): Promise<void> {
    abortIfNeeded(signal);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(resolve, Math.round(ms * this.speed));
      signal.addEventListener(
        "abort",
        () => {
          clearTimeout(timer);
          reject(new DOMException("Task cancelled", "AbortError"));
        },
        { once: true },
      );
    });
  }

  /** Shows a ripple where a finger would tap, then presses the element. */
  async tap(target: Element | null, signal: AbortSignal): Promise<void> {
    if (!target) return;
    abortIfNeeded(signal);
    const screen = this.screen.getBoundingClientRect();
    const box = target.getBoundingClientRect();
    const dot = el("span", { class: "tapdot" });
    dot.style.left = `${box.left - screen.left + box.width / 2}px`;
    dot.style.top = `${box.top - screen.top + box.height / 2}px`;
    this.screen.append(dot);
    target.classList.add("pressed");
    try {
      await this.sleep(380, signal);
    } finally {
      target.classList.remove("pressed");
      dot.remove();
    }
  }

  /** Types text character by character, like a person would. */
  async typeInto(target: HTMLElement | null, text: string, signal: AbortSignal): Promise<void> {
    if (!target) return;
    target.classList.remove("mph");
    target.classList.add("typed");
    target.textContent = "";
    try {
      for (const ch of text) {
        target.textContent += ch;
        await this.sleep(55, signal);
      }
    } finally {
      target.classList.remove("typed");
    }
  }
}
