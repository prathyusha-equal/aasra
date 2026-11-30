/**
 * Siri-style listening state: the phone's screen edge glows and the user's words
 * appear live in a frosted card. No sheet, no chat: just "I'm listening".
 */
export class SiriDictation {
  constructor(
    private readonly screen: HTMLElement,
    private readonly text: HTMLElement,
    private readonly hint: HTMLElement,
  ) {}

  show(listening: boolean, hold: boolean): void {
    this.screen.classList.toggle("siri", listening);
    if (listening) this.hint.textContent = hold ? "Release to send" : "Tap the Aasra button again to send";
  }

  setText(words: string): void {
    this.text.textContent = words || "Go ahead, I’m listening…";
    this.text.classList.toggle("placeholder", !words);
  }
}
