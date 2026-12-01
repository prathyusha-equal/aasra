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
/** "Tell Raghu …", "Message Dr. Sharma …", "रघु को बता दो …": an explicit message wins over keywords inside it. */
const MESSAGE_FIRST =
  /^(please\s+)?(tell|message|text|whatsapp)\b|^(रघु|डॉक्टर शर्मा|डॉ\.? शर्मा) को (बता|बोल|मैसेज)/i;
const TELL_PREFIX =
  /^(please\s+)?(tell|message|text|whatsapp)\s+(raghu|my son|(the\s+)?doctor|dr\.?\s*sharma)\s*(on whatsapp\s*)?(that\s+)?/i;
const HINDI_TELL_PREFIX = /^(रघु|डॉक्टर शर्मा|डॉ\.? शर्मा) को (बता दो|बताओ|बोल दो|बोलो|मैसेज करो)\s*(कि\s*)?/;

function messageIntent(text: string): Intent {
  const contact = LEXICON.doctor.test(text) ? "Dr. Sharma" : "Raghu";
  const message = text.replace(TELL_PREFIX, "").replace(HINDI_TELL_PREFIX, "").trim();
  return { kind: "sendMessage", contact, message: message || "I have reached." };
}

/** Deterministic, offline, multilingual keyword parser. Order encodes priority. */
export function parseIntentByRules(utterance: string): Intent {
  const text = utterance.trim();
  if (LEXICON.removeAccess.test(text)) return { kind: "removeAccess" };
  if (LEXICON.scamQuestion.test(text)) return { kind: "scamCheck", text };
  if (MESSAGE_FIRST.test(text)) return messageIntent(text);
  if (LEXICON.ride.test(text)) return { kind: "bookRide", destination: matchPlace(text) };
  if (LEXICON.health.test(text)) return { kind: "health" };
  if (LEXICON.media.test(text)) {
    const query = toTitle(
      text.replace(PLAY_PREFIX, "").replace(ON_YOUTUBE, "").replace(NATIVE_PLAY_VERB, ""),
    );
    return { kind: "playMedia", query: query || "Ghantasala Bhajan" };
  }
  if (LEXICON.message.test(text)) return messageIntent(text);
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
