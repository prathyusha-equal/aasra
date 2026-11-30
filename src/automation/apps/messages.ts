import { el } from "../../ui/dom";
import type { AutomationRunner } from "../runner";
import { openApp } from "./appShell";

export async function showSms(
  layer: HTMLElement,
  run: AutomationRunner,
  sender: string,
  text: string,
  signal: AbortSignal,
): Promise<void> {
  const body = openApp(layer, "Messages", "messages");
  body.append(el("div", { class: "msms" }, el("small", null, `${sender}, just now`), text));
  await run.sleep(1100, signal);
}

export function flag(layer: HTMLElement): void {
  layer
    .querySelector(".mbody")
    ?.prepend(el("div", { class: "mwarn" }, "Aasra: likely scam. Don’t reply or share your OTP."));
}
