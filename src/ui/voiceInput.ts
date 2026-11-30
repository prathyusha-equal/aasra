import type { Lang } from "../domain/types";
import { RecognitionError, type SpeechRecognizer, type SpeechSynthesizer } from "../services/speech/types";
import type { AssistButton } from "./assistButton";
import type { SiriDictation } from "./siriDictation";
import type { VoiceOverlay } from "./voiceOverlay";

/**
 * Glues the microphone to the assistant: collects a transcript while listening
 * and hands it over when the user stops (unless they cancelled by dragging).
 */
export class VoiceInputController {
  private transcript = "";
  private cancelled = false;
  private hold = false;
  private button: AssistButton | null = null;

  constructor(
    private readonly recognizer: SpeechRecognizer,
    private readonly speaker: SpeechSynthesizer,
    private readonly overlay: VoiceOverlay,
    private readonly dictation: SiriDictation,
    private readonly lang: () => Lang,
    private readonly onUtterance: (text: string) => void,
    private readonly keepTurn: () => boolean,
  ) {}

  attach(button: AssistButton): void {
    this.button = button;
  }

  get available(): boolean {
    return this.recognizer.available;
  }

  get listening(): boolean {
    return this.recognizer.listening;
  }

  start(): void {
    this.transcript = "";
    this.cancelled = false;
    this.hold = false;
    this.speaker.cancel();
    // Keep a confirmation card on screen while she answers it; otherwise clear the way for dictation.
    if (!this.keepTurn()) this.overlay.close();
    this.dictation.setText("");
    this.dictation.show(true, false);
    this.recognizer
      .start(this.lang(), {
        onPartial: (text) => this.dictation.setText(this.transcript ? `${this.transcript} ${text}` : text),
        onFinal: (text) => {
          this.transcript = this.transcript ? `${this.transcript} ${text}` : text;
          this.dictation.setText(this.transcript);
        },
        onStateChange: (on) => {
          this.button?.setListening(on);
          this.dictation.show(on, this.hold);
        },
        onEnd: () => this.finish(),
      })
      .catch((error: unknown) => {
        this.button?.setListening(false);
        this.dictation.show(false, false);
        const denied = error instanceof RecognitionError && error.code === "not_granted";
        this.overlay.hint(
          denied ? "Microphone is off for this page." : "Couldn’t start listening. Tap the button again.",
        );
      });
  }

  stop(cancel: boolean): void {
    if (cancel) this.cancelled = true;
    if (this.recognizer.listening) this.recognizer.stop();
  }

  markHold(): void {
    this.hold = true;
    this.dictation.show(true, true);
  }

  private finish(): void {
    const text = this.transcript.trim();
    this.transcript = "";
    this.hold = false;
    if (this.cancelled) {
      this.cancelled = false;
      return;
    }
    if (text) this.onUtterance(text);
  }
}
