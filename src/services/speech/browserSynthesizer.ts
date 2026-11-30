import { LANGUAGES } from "../../config/languages";
import type { SpeechSynthesizer, Utterance } from "./types";

/** Picks the best installed voice for a BCP 47 tag: exact match first, then same language. */
export function pickVoice(
  voices: readonly SpeechSynthesisVoice[],
  bcp47: string,
): SpeechSynthesisVoice | null {
  const want = bcp47.toLowerCase();
  const base = want.slice(0, 2);
  const normalise = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace("_", "-");
  return (
    voices.find((v) => normalise(v) === want) ?? voices.find((v) => normalise(v).startsWith(base)) ?? null
  );
}

/**
 * Uses the device's built-in voices, slightly slower for older listeners.
 * Many desktops have no Telugu or Hindi voice; reading Indic script with an English voice
 * sounds like gibberish, so in that case the English version of the line is spoken instead.
 */
export class BrowserSynthesizer implements SpeechSynthesizer {
  private active = false;

  constructor(private readonly rate = 0.9) {
    if (this.supported) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.addEventListener?.("voiceschanged", () => window.speechSynthesis.getVoices());
    }
  }

  get speaking(): boolean {
    return this.active;
  }

  speak({ text, lang, fallbackText }: Utterance): void {
    if (!this.supported) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const voices = synth.getVoices();
    const native = pickVoice(voices, LANGUAGES[lang].bcp47);
    const english = pickVoice(voices, "en-IN") ?? pickVoice(voices, "en-GB") ?? pickVoice(voices, "en-US");
    const useNative = native !== null || !fallbackText;
    const utterance = new SpeechSynthesisUtterance(useNative ? text : fallbackText);
    const voice = useNative ? native : english;
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = useNative ? LANGUAGES[lang].bcp47 : "en-IN";
    }
    utterance.rate = this.rate;
    utterance.onstart = () => (this.active = true);
    utterance.onend = utterance.onerror = () => (this.active = false);
    synth.speak(utterance);
  }

  cancel(): void {
    if (this.supported) window.speechSynthesis.cancel();
    this.active = false;
  }

  private get supported(): boolean {
    return typeof window !== "undefined" && "speechSynthesis" in window;
  }
}
