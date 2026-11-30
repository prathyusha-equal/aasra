export interface AssistButtonHandlers {
  canListen(): boolean;
  isListening(): boolean;
  /** Called inside the pointer gesture, as browsers require for microphone access. */
  startListening(): void;
  stopListening(cancel: boolean): void;
  onHoldStart(): void;
  onUnavailable(): void;
}

const HOLD_MS = 350;
const DRAG_THRESHOLD_PX = 8;
const EDGE_GAP_PX = 10;

interface Press {
  x: number;
  y: number;
  left: number;
  top: number;
  moved: boolean;
  wasListening: boolean;
  startedHere: boolean;
  hold: boolean;
  timer: ReturnType<typeof setTimeout>;
}

/**
 * The floating Aasra button, modelled on accessibility shortcuts:
 * tap to start and tap again to send, press and hold to talk, drag to move (snaps to an edge).
 */
export class AssistButton {
  private press: Press | null = null;
  private userMoved = false;

  constructor(
    private readonly button: HTMLElement,
    private readonly handlers: AssistButtonHandlers,
  ) {
    button.addEventListener("pointerdown", (e) => this.onDown(e));
    button.addEventListener("pointermove", (e) => this.onMove(e));
    button.addEventListener("pointerup", () => this.onUp());
    button.addEventListener("pointercancel", () => this.onCancel());
    button.addEventListener("keydown", (e) => this.onKey(e));
  }

  setListening(on: boolean): void {
    this.button.classList.toggle("on", on);
    this.button.setAttribute("aria-label", on ? "Listening. Tap to stop" : "Aasra. Tap or hold to talk");
  }

  /** Moves the button out of the overlay's way, unless the user placed it themselves. */
  setRaised(raised: boolean): void {
    if (!this.userMoved) this.button.style.top = raised ? "15%" : "";
  }

  private onDown(e: PointerEvent): void {
    e.preventDefault();
    try {
      this.button.setPointerCapture(e.pointerId);
    } catch {
      // Pointer capture is best effort.
    }
    const parent = this.parentRect();
    const box = this.button.getBoundingClientRect();
    const wasListening = this.handlers.isListening();
    const canStart = this.handlers.canListen() && !wasListening;
    if (canStart) this.handlers.startListening();
    const press: Press = {
      x: e.clientX,
      y: e.clientY,
      left: box.left - parent.left,
      top: box.top - parent.top,
      moved: false,
      wasListening,
      startedHere: canStart,
      hold: false,
      timer: setTimeout(() => {
        if (!press.moved && press.startedHere) {
          press.hold = true;
          this.handlers.onHoldStart();
        }
      }, HOLD_MS),
    };
    this.press = press;
  }

  private onMove(e: PointerEvent): void {
    const press = this.press;
    if (!press) return;
    const dx = e.clientX - press.x;
    const dy = e.clientY - press.y;
    if (!press.moved && Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) {
      press.moved = true;
      this.userMoved = true;
      this.button.classList.add("dragging");
      if (press.startedHere) this.handlers.stopListening(true);
    }
    if (!press.moved) return;
    const parent = this.button.offsetParent as HTMLElement;
    const maxLeft = parent.clientWidth - this.button.offsetWidth - 6;
    const maxTop = parent.clientHeight - this.button.offsetHeight - 40;
    this.button.style.right = "auto";
    this.button.style.left = `${Math.max(6, Math.min(maxLeft, press.left + dx))}px`;
    this.button.style.top = `${Math.max(50, Math.min(maxTop, press.top + dy))}px`;
  }

  private onUp(): void {
    const press = this.press;
    if (!press) return;
    clearTimeout(press.timer);
    this.press = null;
    this.button.classList.remove("dragging");

    if (press.moved) return this.snapToEdge();
    if (!this.handlers.canListen()) return this.handlers.onUnavailable();
    if (press.hold || press.wasListening) this.handlers.stopListening(false);
  }

  private onCancel(): void {
    if (this.press?.startedHere) this.handlers.stopListening(true);
    if (this.press) clearTimeout(this.press.timer);
    this.press = null;
    this.button.classList.remove("dragging");
  }

  private onKey(e: KeyboardEvent): void {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (!this.handlers.canListen()) return this.handlers.onUnavailable();
    if (this.handlers.isListening()) this.handlers.stopListening(false);
    else this.handlers.startListening();
  }

  private snapToEdge(): void {
    const parent = this.button.offsetParent as HTMLElement;
    const middle = (parent.clientWidth - this.button.offsetWidth) / 2;
    const left = parseFloat(this.button.style.left) || 0;
    this.button.style.left = `${left < middle ? EDGE_GAP_PX : parent.clientWidth - this.button.offsetWidth - EDGE_GAP_PX}px`;
  }

  private parentRect(): DOMRect {
    return (this.button.offsetParent as HTMLElement).getBoundingClientRect();
  }
}
