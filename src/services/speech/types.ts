import type { Lang } from "../../domain/types";

export interface RecognitionCallbacks {
  onPartial(text: string): void;
  onFinal(text: string): void;
  onStateChange(listening: boolean): void;
  onEnd(): void;
}

/** Speech-to-text. The production app swaps in an on-device or Indian-language provider. */
export interface SpeechRecognizer {
  readonly available: boolean;
  readonly listening: boolean;
  start(lang: Lang, callbacks: RecognitionCallbacks): Promise<void>;
  stop(): void;
}

/** One line to speak, with an English version for devices without a voice for `lang`. */
export interface Utterance {
  text: string;
  lang: Lang;
  fallbackText?: string;
}

/** Text-to-speech. */
export interface SpeechSynthesizer {
  speak(utterance: Utterance): void;
  cancel(): void;
  /** True while something is being spoken. */
  readonly speaking: boolean;
}

export class RecognitionError extends Error {
  constructor(readonly code: "not_granted" | "unavailable") {
    super(code);
    this.name = "RecognitionError";
  }
}
