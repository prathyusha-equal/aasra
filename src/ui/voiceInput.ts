import type { Lang } from "../domain/types";
import {
  RecognitionError,
  type RecognitionErrorCode,
  type SpeechRecognizer,
  type SpeechSynthesizer,
} from "../services/speech/types";
import type { AssistButton } from "./assistButton";
import type { SiriDictation } from "./siriDictation";
import type { VoiceOverlay } from "./voiceOverlay";

const TYPE_INSTEAD = "or type below.";

/** What to tell the user when voice fails. Never leave her looking at "I'm listening". */
export function voiceProblemHint(code: RecognitionErrorCode | "nothing_heard", isIOS: boolean): string {
  switch (code) {
    case "not_granted":
      return isIOS
        ? `Voice is off on this iPhone. Turn on Dictation in Settings → General → Keyboard, ${TYPE_INSTEAD}`
        : `The microphone is blocked for this page. Allow it in the browser, ${TYPE_INSTEAD}`;
    case "unavailable":
      return `Voice isn’t available in this browser. Use Chrome, ${TYPE_INSTEAD}`;
    case "network":
      return `Can’t reach the speech service. Check the internet, ${TYPE_INSTEAD}`;
    case "no_speech":
      return `I didn’t hear anything. Tap the button and speak, ${TYPE_INSTEAD}`;
    case "no_mic":
      return "No microphone found. Please type below instead.";
    case "language":
      return `This browser can’t listen in this language. Switch to English, ${TYPE_INSTEAD}`;
    case "nothing_heard":
      return `I didn’t catch that. Tap the button and try again, ${TYPE_INSTEAD}`;
    case "unknown":
      return "Voice stopped working. Please type below instead.";
  }
}

/** iPhone and iPad browsers all use Safari's engine, whose speech input needs Dictation on. */
function detectIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

/**
 * Glues the microphone to the assistant: collects a transcript while listening
 * and hands it over when the user stops (unless they cancelled by dragging).
 */
export class VoiceInputController {
  private transcript = "";
  private partial = "";
  private error: RecognitionErrorCode | null = null;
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
    /** Called when voice can't be used, so the UI can offer typing (and keyboard dictation). */
    private readonly offerTyping: () => void = () => undefined,
    private readonly isIOS: boolean = detectIOS(),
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
    this.partial = "";
    this.error = null;
    this.cancelled = false;
    this.hold = false;
    this.speaker.cancel();
    // Keep a confirmation card on screen while she answers it; otherwise clear the way for dictation.
    if (!this.keepTurn()) this.overlay.close();
    this.dictation.setText("");
    this.dictation.show(true, false);
    this.recognizer
      .start(this.lang(), {
        onPartial: (text) => {
          this.partial = text.trim();
          this.dictation.setText(this.transcript ? `${this.transcript} ${text}` : text);
        },
        onFinal: (text) => {
          this.partial = "";
          this.transcript = this.transcript ? `${this.transcript} ${text}` : text;
          this.dictation.setText(this.transcript);
        },
        onError: (code) => {
          this.error = code;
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
        const code = error instanceof RecognitionError ? error.code : "unknown";
        this.reportProblem(code);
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
    // Safari often never marks a result final, especially after a tap to stop:
    // keep what was heard so far instead of dropping it.
    const text = [this.transcript, this.partial].join(" ").trim();
    const error = this.error;
    this.transcript = "";
    this.partial = "";
    this.error = null;
    this.hold = false;
    if (this.cancelled) {
      this.cancelled = false;
      return;
    }
    if (text) return this.onUtterance(text);
    this.reportProblem(error ?? "nothing_heard");
  }

  private reportProblem(code: RecognitionErrorCode | "nothing_heard"): void {
    this.overlay.hint(voiceProblemHint(code, this.isIOS));
    this.offerTyping();
  }
}
