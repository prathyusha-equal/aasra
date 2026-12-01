import { LANGUAGES } from "../../config/languages";
import type { Lang } from "../../domain/types";
import {
  RecognitionError,
  toRecognitionErrorCode,
  type RecognitionCallbacks,
  type SpeechRecognizer,
} from "./types";

/** Safari sometimes never fires "end" after stop(); finish ourselves after this long. */
const STOP_GRACE_MS = 1500;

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
  abort?(): void;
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
  private forceEnd: (() => void) | null = null;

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
      let started = false;
      let ended = false;

      const end = () => {
        if (ended) return;
        ended = true;
        this.forceEnd = null;
        this.active = false;
        if (this.recognition === rec) this.recognition = null;
        cb.onStateChange(false);
        cb.onEnd();
      };
      this.forceEnd = end;

      rec.onstart = () => {
        started = true;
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
        const code = toRecognitionErrorCode(event.error);
        if (!code) return;
        if (!started) {
          // Failed before listening began (e.g. Siri/Dictation off on iPhone): nothing to finish.
          ended = true;
          this.forceEnd = null;
          this.active = false;
          reject(new RecognitionError(code));
          return;
        }
        cb.onError(code);
      };
      rec.onend = () => {
        if (!started) {
          // Ended without ever starting and without an error: treat as unavailable.
          if (!ended) reject(new RecognitionError("unavailable"));
          ended = true;
          this.forceEnd = null;
          return;
        }
        end();
      };
      this.recognition = rec;
      try {
        rec.start();
      } catch {
        ended = true;
        this.forceEnd = null;
        reject(new RecognitionError("unavailable"));
      }
    });
  }

  stop(): void {
    const rec = this.recognition;
    const forceEnd = this.forceEnd;
    try {
      rec?.stop();
    } catch {
      // Already stopped.
    }
    if (forceEnd) {
      setTimeout(() => {
        if (this.forceEnd !== forceEnd) return;
        try {
          rec?.abort?.();
        } catch {
          // Ignore.
        }
        forceEnd();
      }, STOP_GRACE_MS);
    }
  }
}
