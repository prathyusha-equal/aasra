const SCAM_SIGNALS =
  /\botp\b|\bkyc\b|\bpin\b|lottery|prize|you have won|blocked|suspend|bit\.ly|tinyurl|https?:\/\/|ओटीपी|ఓటీపీ/i;

/**
 * Flags messages that ask for credentials or push suspicious links.
 * In production this runs on the device, so message text never leaves the phone.
 */
export function isLikelyScam(message: string): boolean {
  return SCAM_SIGNALS.test(message);
}
