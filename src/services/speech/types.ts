import type { Lang } from "../../domain/types";

export interface RecognitionCallbacks {
  onPartial(text: string): void;
  onFinal(text: string): void;
  onStateChange(listening: boolean): void;
  /** A problem after listening started (no speech heard, network, mic lost). */
  onError(code: RecognitionErrorCode): void;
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

export type RecognitionErrorCode =
  "not_granted" | "unavailable" | "network" | "no_speech" | "no_mic" | "language" | "unknown";

/** Maps a Web Speech API error string to our code. "aborted" means we stopped it ourselves. */
export function toRecognitionErrorCode(error: string): RecognitionErrorCode | null {
  switch (error) {
    case "aborted":
      return null;
    case "not-allowed":
    case "service-not-allowed":
      return "not_granted";
    case "network":
      return "network";
    case "no-speech":
      return "no_speech";
    case "audio-capture":
      return "no_mic";
    case "language-not-supported":
      return "language";
    default:
      return "unknown";
  }
}

export class RecognitionError extends Error {
  constructor(readonly code: RecognitionErrorCode) {
    super(code);
    this.name = "RecognitionError";
  }
}
