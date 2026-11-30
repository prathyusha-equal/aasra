import type { PlaceName } from "./types";

const PLACE_PATTERNS: ReadonlyArray<readonly [PlaceName, RegExp]> = [
  ["Apollo Hospital", /apollo|hospital|अपोलो|अस्पताल|హాస్పిటల్|అపోలో|ఆసుపత్రి/i],
  ["Temple", /temple|mandir|gudi|मंदिर|గుడి|మందిరం|ఆలయం/i],
  ["Home", /\bhome\b|\bghar\b|घर|ఇంటి|ఇల్లు/i],
];

/** Finds a saved place mentioned in free text, in any supported language. */
export function matchPlace(text: string | null | undefined): PlaceName | null {
  if (!text) return null;
  for (const [name, pattern] of PLACE_PATTERNS) if (pattern.test(text)) return name;
  return null;
}
