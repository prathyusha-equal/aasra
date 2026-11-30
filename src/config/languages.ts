import type { Lang } from "../domain/types";

export interface LanguageInfo {
  /** BCP 47 tag for speech recognition and synthesis. */
  bcp47: string;
  label: string;
  yes: string;
  no: string;
}

export const LANGUAGES: Record<Lang, LanguageInfo> = {
  te: { bcp47: "te-IN", label: "Telugu", yes: "అవును", no: "వద్దు" },
  hi: { bcp47: "hi-IN", label: "Hindi", yes: "हाँ", no: "नहीं" },
  en: { bcp47: "en-IN", label: "English", yes: "Yes", no: "No" },
};
