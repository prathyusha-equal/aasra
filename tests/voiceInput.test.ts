import { describe, expect, it, vi } from "vitest";
import type { RecognitionCallbacks, SpeechRecognizer } from "../src/services/speech/types";
import { SiriDictation } from "../src/ui/siriDictation";
import { VoiceInputController } from "../src/ui/voiceInput";
import type { VoiceOverlay } from "../src/ui/voiceOverlay";

class FakeRecognizer implements SpeechRecognizer {
  available = true;
  listening = false;
  cb: RecognitionCallbacks | null = null;
  async start(_lang: string, cb: RecognitionCallbacks) {
    this.cb = cb;
    this.listening = true;
    cb.onStateChange(true);
  }
  stop() {
    this.cb?.onFinal("हनुमान चालीसा चला दो");
    this.listening = false;
    this.cb?.onStateChange(false);
    this.cb?.onEnd();
  }
}

function setup() {
  document.body.innerHTML = `<div class="screen"><span id="t"></span><span id="h"></span></div>`;
  const screen = document.querySelector<HTMLElement>(".screen")!;
  const dictation = new SiriDictation(screen, document.getElementById("t")!, document.getElementById("h")!);
  const overlay = { close: vi.fn(), hint: vi.fn() } as unknown as VoiceOverlay;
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
  );
  return { screen, recognizer, controller, onUtterance };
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
});
