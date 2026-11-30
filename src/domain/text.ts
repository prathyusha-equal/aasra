/** Turns "play hanuman chalisa on youtube?" style fragments into a clean title. */
export function toTitle(text: string): string {
  return text
    .trim()
    .replace(/[?.!]+$/, "")
    .replace(/\b([a-z])/g, (m) => m.toUpperCase());
}
