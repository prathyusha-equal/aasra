import { LEXICON } from "./lexicon";
import { matchPlace } from "./places";
import { toTitle } from "./text";
import type { Intent } from "./types";

/** Anything that can turn an utterance into an intent: rules today, an LLM tomorrow. */
export interface IntentParser {
  parse(utterance: string): Promise<Intent>;
}

const PLAY_PREFIX = /^(please\s+)?play\s+(a\s+)?/i;
const ON_YOUTUBE = /\s+(on|in)\s+youtube$/i;
const NATIVE_PLAY_VERB = /\s*(चला दो|चलाओ|लगा दो|लगाओ|बजाओ|सुनाओ|పెట్టు|పెట్టండి|ప్లే చేయి)\s*$/;
const TELL_PREFIX = /^(please\s+)?tell\s+raghu\s+(that\s+)?/i;

/** Deterministic, offline, multilingual keyword parser. Order encodes priority. */
export function parseIntentByRules(utterance: string): Intent {
  const text = utterance.trim();
  if (LEXICON.removeAccess.test(text)) return { kind: "removeAccess" };
  if (LEXICON.ride.test(text)) return { kind: "bookRide", destination: matchPlace(text) };
  if (LEXICON.health.test(text)) return { kind: "health" };
  if (LEXICON.media.test(text)) {
    const query = toTitle(
      text.replace(PLAY_PREFIX, "").replace(ON_YOUTUBE, "").replace(NATIVE_PLAY_VERB, ""),
    );
    return { kind: "playMedia", query: query || "Ghantasala Bhajan" };
  }
  if (LEXICON.message.test(text)) {
    return { kind: "sendMessage", message: text.replace(TELL_PREFIX, "") || "I have reached." };
  }
  if (LEXICON.call.test(text)) {
    return { kind: "call", contact: LEXICON.doctor.test(text) ? "Dr. Sharma" : "Raghu" };
  }
  if (LEXICON.scam.test(text)) return { kind: "scamCheck", text };
  return { kind: "unknown" };
}

export class RuleBasedIntentParser implements IntentParser {
  async parse(utterance: string): Promise<Intent> {
    return parseIntentByRules(utterance);
  }
}

/**
 * Tries a primary parser (for example an LLM) and falls back to rules when it fails,
 * times out, or returns "unknown". Keeps the assistant working offline.
 */
export class FallbackIntentParser implements IntentParser {
  constructor(
    private readonly primary: IntentParser,
    private readonly fallback: IntentParser = new RuleBasedIntentParser(),
  ) {}

  async parse(utterance: string): Promise<Intent> {
    try {
      const intent = await this.primary.parse(utterance);
      if (intent.kind !== "unknown") return intent;
    } catch {
      // Fall through to the deterministic parser.
    }
    return this.fallback.parse(utterance);
  }
}
