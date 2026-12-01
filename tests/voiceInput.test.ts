import { describe, expect, it, vi } from "vitest";
import {
  RecognitionError,
  toRecognitionErrorCode,
  type RecognitionCallbacks,
  type SpeechRecognizer,
} from "../src/services/speech/types";
import { SiriDictation } from "../src/ui/siriDictation";
import { VoiceInputController } from "../src/ui/voiceInput";
import type { VoiceOverlay } from "../src/ui/voiceOverlay";

class FakeRecognizer implements SpeechRecognizer {
  available = true;
  listening = false;
  cb: RecognitionCallbacks | null = null;
  /** What the browser delivers as final when stopped; null mimics Safari sending no final result. */
  finalOnStop: string | null = "हनुमान चालीसा चला दो";
  failStart: RecognitionError | null = null;
  async start(_lang: string, cb: RecognitionCallbacks) {
    if (this.failStart) throw this.failStart;
    this.cb = cb;
    this.listening = true;
    cb.onStateChange(true);
  }
  stop() {
    if (this.finalOnStop !== null) this.cb?.onFinal(this.finalOnStop);
    this.listening = false;
    this.cb?.onStateChange(false);
    this.cb?.onEnd();
  }
}

function setup(isIOS = false) {
  document.body.innerHTML = `<div class="screen"><span id="t"></span><span id="h"></span></div>`;
  const screen = document.querySelector<HTMLElement>(".screen")!;
  const dictation = new SiriDictation(screen, document.getElementById("t")!, document.getElementById("h")!);
  const hint = vi.fn();
  const overlay = { close: vi.fn(), hint } as unknown as VoiceOverlay;
  const offerTyping = vi.fn();
  const recognizer = new FakeRecognizer();
  const onUtterance = vi.fn();
  const controller = new VoiceInputController(
    recognizer,
    { speak: vi.fn(), cancel: vi.fn(), speaking: false },
    overlay,
    dictation,
    () => "hi",
    onUtterance,
    () => false,
    offerTyping,
    isIOS,
  );
  return { screen, recognizer, controller, onUtterance, hint, offerTyping };
}

describe("VoiceInputController with Siri-style dictation", () => {
  it("shows the glow and live words while listening, and clears them when done", async () => {
    const { screen, recognizer, controller, onUtterance } = setup();
    controller.start();
    await Promise.resolve();
    expect(screen.classList.contains("siri")).toBe(true);
    recognizer.cb?.onPartial("हनुमान चालीसा");
    expect(screen.textContent).toContain("हनुमान चालीसा");
    controller.stop(false);
    expect(screen.classList.contains("siri")).toBe(false);
    expect(onUtterance).toHaveBeenCalledWith("हनुमान चालीसा चला दो");
  });

  it("drops the utterance when cancelled by dragging", async () => {
    const { controller, onUtterance } = setup();
    controller.start();
    await Promise.resolve();
    controller.stop(true);
    expect(onUtterance).not.toHaveBeenCalled();
  });

  it("sends what was heard so far when the browser never gives a final result (iPhone Safari)", async () => {
    const { recognizer, controller, onUtterance, hint } = setup();
    recognizer.finalOnStop = null;
    controller.start();
    await Promise.resolve();
    recognizer.cb?.onPartial("Play Hanuman Chalisa");
    controller.stop(false);
    expect(onUtterance).toHaveBeenCalledWith("Play Hanuman Chalisa");
    expect(hint).not.toHaveBeenCalled();
  });

  it("says it didn't catch anything and offers typing, instead of failing silently", async () => {
    const { recognizer, controller, onUtterance, hint, offerTyping } = setup();
    recognizer.finalOnStop = null;
    controller.start();
    await Promise.resolve();
    controller.stop(false);
    expect(onUtterance).not.toHaveBeenCalled();
    expect(hint).toHaveBeenCalledWith(expect.stringContaining("didn’t catch"));
    expect(offerTyping).toHaveBeenCalled();
  });

  it("explains an error that happens while listening", async () => {
    const { recognizer, controller, hint, offerTyping } = setup();
    recognizer.finalOnStop = null;
    controller.start();
    await Promise.resolve();
    recognizer.cb?.onError("network");
    controller.stop(false);
    expect(hint).toHaveBeenCalledWith(expect.stringContaining("speech service"));
    expect(offerTyping).toHaveBeenCalled();
  });

  it("tells iPhone users to turn on Dictation when voice is refused", async () => {
    const { recognizer, controller, hint, offerTyping, screen } = setup(true);
    recognizer.failStart = new RecognitionError("not_granted");
    controller.start();
    await new Promise((r) => setTimeout(r, 0));
    expect(hint).toHaveBeenCalledWith(expect.stringContaining("Dictation"));
    expect(offerTyping).toHaveBeenCalled();
    expect(screen.classList.contains("siri")).toBe(false);
  });
});

describe("toRecognitionErrorCode", () => {
  it("maps browser errors, treating Safari's service-not-allowed as not granted", () => {
    expect(toRecognitionErrorCode("service-not-allowed")).toBe("not_granted");
    expect(toRecognitionErrorCode("not-allowed")).toBe("not_granted");
    expect(toRecognitionErrorCode("no-speech")).toBe("no_speech");
    expect(toRecognitionErrorCode("aborted")).toBeNull();
    expect(toRecognitionErrorCode("something-new")).toBe("unknown");
  });
});
