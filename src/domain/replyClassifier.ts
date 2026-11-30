import { LEXICON } from "./lexicon";
import type { Reply } from "./types";

/** Classifies an answer to a yes/no or "have you taken it?" question. "No" wins over "yes". */
export function classifyReply(text: string): Reply {
  if (LEXICON.no.test(text)) return "no";
  if (LEXICON.taken.test(text)) return "taken";
  if (LEXICON.yes.test(text)) return "yes";
  return "other";
}
