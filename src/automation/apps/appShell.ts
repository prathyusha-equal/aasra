import { el } from "../../ui/dom";
import { svgIcon, type IconName } from "../icons";

/** Renders an app's top bar and an empty body into the app layer, and returns the body. */
export function openApp(layer: HTMLElement, title: string, icon: IconName): HTMLElement {
  const body = el("div", { class: "mbody" });
  const bar = el("div", { class: "mbar" }, svgIcon(icon, "mico"), el("span", { class: "mtitle" }, title));
  layer.replaceChildren(el("div", { class: "mapp" }, bar, body));
  layer.classList.add("open");
  return body;
}

export function setAppTitle(layer: HTMLElement, title: string): void {
  const t = layer.querySelector(".mtitle");
  if (t) t.textContent = title;
}

export const field = (label: string | null, id: string, placeholder: string) =>
  el(
    "div",
    { class: "mfield", id: `${id}Field` },
    label ? el("span", { class: "mlabel" }, label) : null,
    el("span", { class: "mph", id }, placeholder),
  );

export const optionRow = (title: string, sub: string, value: string, id?: string) =>
  el(
    "div",
    { class: "mrow", id },
    el("div", null, el("b", null, title), el("small", null, sub)),
    el("b", null, value),
  );

export const map = () => el("div", { class: "mmap" });
