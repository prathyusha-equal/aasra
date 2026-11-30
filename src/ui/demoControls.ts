import type { Lang } from "../domain/types";
import { byId } from "./dom";

export interface DemoHandlers {
  say(text: string): void;
  simulateScamSms(): void;
  setLanguage(lang: Lang): void;
  reset(): void;
}

/** Controls outside the phones, for judges and demos without a microphone. */
export function bindDemoControls(h: DemoHandlers): void {
  document
    .querySelectorAll<HTMLElement>(".chip[data-say]")
    .forEach((chip) => chip.addEventListener("click", () => chip.dataset.say && h.say(chip.dataset.say)));
  byId("scamDemo").addEventListener("click", () => h.simulateScamSms());

  const form = byId<HTMLFormElement>("typeForm");
  const input = byId<HTMLInputElement>("typeIn");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = input.value;
    input.value = "";
    h.say(text);
  });

  byId<HTMLSelectElement>("lang").addEventListener("change", (e) =>
    h.setLanguage((e.target as HTMLSelectElement).value as Lang),
  );
  byId("reset").addEventListener("click", () => h.reset());

  const show = (which: "user" | "fam") => {
    byId("colUser").toggleAttribute("hidden-mobile", which !== "user");
    byId("colFam").toggleAttribute("hidden-mobile", which !== "fam");
    byId("tabUser").setAttribute("aria-pressed", String(which === "user"));
    byId("tabFam").setAttribute("aria-pressed", String(which === "fam"));
  };
  byId("tabUser").addEventListener("click", () => show("user"));
  byId("tabFam").addEventListener("click", () => show("fam"));
  show("user");
}
