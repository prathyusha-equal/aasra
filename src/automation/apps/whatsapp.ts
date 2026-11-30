import type { Contact } from "../../domain/types";
import { el } from "../../ui/dom";
import { svgIcon } from "../icons";
import type { AutomationRunner } from "../runner";
import { openApp, setAppTitle } from "./appShell";

const chatRow = (initial: string, name: string, preview: string) =>
  el(
    "div",
    { class: "mchat" },
    el("span", { class: "mavatar" }, initial),
    el("div", null, el("b", null, name), el("small", null, preview)),
  );

export async function draft(
  layer: HTMLElement,
  run: AutomationRunner,
  contact: Contact,
  message: string,
  signal: AbortSignal,
  status: (t: string) => void,
): Promise<void> {
  const body = openApp(layer, "WhatsApp", "whatsapp");
  const target = chatRow(contact.charAt(0), contact, "Call me when you reach");
  body.append(target, chatRow("F", "Family", "Photos from Sunday"), chatRow("S", "Sarala", "Temple at 6?"));
  await run.sleep(600, signal);

  status(`Opening ${contact}’s chat…`);
  await run.tap(target, signal);
  setAppTitle(layer, contact);
  const send = el("button", { class: "msend", id: "wSend", type: "button", tabindex: "-1" }, svgIcon("send"));
  body.replaceChildren(
    el(
      "div",
      { class: "mthread" },
      el("div", { class: "mbubble in" }, "Call me when you reach, Amma", el("small", null, "8:12 AM")),
    ),
    el(
      "div",
      { class: "mcompose" },
      el("div", { class: "mfield" }, el("span", { class: "mph", id: "wText" }, "Message")),
      send,
    ),
  );
  status("Typing your message…");
  await run.sleep(300, signal);
  await run.typeInto(layer.querySelector<HTMLElement>("#wText"), message, signal);
}

export async function send(
  layer: HTMLElement,
  run: AutomationRunner,
  message: string,
  signal: AbortSignal,
  status: (t: string) => void,
): Promise<void> {
  status("Sending…");
  await run.tap(layer.querySelector("#wSend"), signal);
  layer
    .querySelector(".mthread")
    ?.append(el("div", { class: "mbubble" }, message, el("small", null, "Now ✓✓")));
  const input = layer.querySelector<HTMLElement>("#wText");
  if (input) {
    input.textContent = "Message";
    input.classList.add("mph");
  }
}
