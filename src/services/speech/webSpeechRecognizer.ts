import { LANGUAGES } from "../../config/languages";
import type { Lang } from "../../domain/types";
import { RecognitionError, type RecognitionCallbacks, type SpeechRecognizer } from "./types";

// Minimal typings for the Web Speech API, which TypeScript's DOM lib does not ship.
interface SpeechResultLike {
  readonly isFinal: boolean;
  readonly 0: { readonly transcript: string };
}
interface SpeechEventLike {
  readonly resultIndex: number;
  readonly results: ArrayLike<SpeechResultLike>;
}
interface WebSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onstart: (() => void) | null;
  onresult: ((event: SpeechEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}
type RecognitionCtor = new () => WebSpeechRecognition;

function findRecognitionCtor(): RecognitionCtor | undefined {
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

/** Browser speech recognition (Chrome, Edge, Android Chrome). */
export class WebSpeechRecognizer implements SpeechRecognizer {
  private readonly Ctor = findRecognitionCtor();
  private recognition: WebSpeechRecognition | null = null;
  private active = false;

  get available(): boolean {
    return this.Ctor !== undefined;
  }

  get listening(): boolean {
    return this.active;
  }

  start(lang: Lang, cb: RecognitionCallbacks): Promise<void> {
    const Ctor = this.Ctor;
    if (!Ctor) return Promise.reject(new RecognitionError("unavailable"));
    return new Promise((resolve, reject) => {
      const rec = new Ctor();
      rec.lang = LANGUAGES[lang].bcp47;
      rec.interimResults = true;
      // Ends on its own when the user stops talking, like Siri.
      rec.continuous = false;
      rec.onstart = () => {
        this.active = true;
        cb.onStateChange(true);
        resolve();
      };
      rec.onresult = (event) => {
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (!result) continue;
          const text = result[0].transcript;
          if (result.isFinal) cb.onFinal(text.trim());
          else cb.onPartial(text);
        }
      };
      rec.onerror = (event) => {
        if (event.error === "not-allowed") {
          this.active = false;
          cb.onStateChange(false);
          reject(new RecognitionError("not_granted"));
        }
      };
      rec.onend = () => {
        this.active = false;
        cb.onStateChange(false);
        cb.onEnd();
      };
      this.recognition = rec;
      try {
        rec.start();
      } catch {
        reject(new RecognitionError("unavailable"));
      }
    });
  }

  stop(): void {
    try {
      this.recognition?.stop();
    } catch {
      // Already stopped.
    }
  }
}
