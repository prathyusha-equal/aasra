import type { Contact } from "../../domain/types";
import { el } from "../../ui/dom";
import { svgIcon } from "../icons";
import type { AutomationRunner } from "../runner";

export async function call(
  layer: HTMLElement,
  run: AutomationRunner,
  contact: Contact,
  signal: AbortSignal,
): Promise<void> {
  const timer = el("div", { class: "mcenter" }, "Calling…");
  const screen = el(
    "div",
    { class: "mcall" },
    el("span", { class: "mavatar" }, contact.replace("Dr. ", "").charAt(0)),
    el("div", { class: "mname" }, contact),
    timer,
    el("button", { class: "mend", type: "button", tabindex: "-1", "aria-label": "End call" }, svgIcon("end")),
  );
  layer.replaceChildren(el("div", { class: "mapp" }, screen));
  layer.classList.add("open");
  await run.sleep(2700, signal);
  let seconds = 0;
  const tick = setInterval(() => {
    if (signal.aborted || !timer.isConnected) return clearInterval(tick);
    seconds += 1;
    timer.textContent = `0:${String(seconds).padStart(2, "0")}`;
  }, 1000);
}
