const SCAM_SIGNALS =
  /\botp\b|\bkyc\b|\bpin\b|lottery|prize|you have won|\bwon\b|reward|refund|blocked|suspend|disconnect|expire|verify|click|urgent|bit\.ly|tinyurl|https?:\/\/|[a-z0-9-]+\.(in|com|xyz|top|link)\b|ओटीपी|ఓటీపీ/i;

/**
 * Flags messages that ask for credentials or push suspicious links.
 * In production this runs on the device, so message text never leaves the phone.
 */
export function isLikelyScam(message: string): boolean {
  return SCAM_SIGNALS.test(message);
}
