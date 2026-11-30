import type { Driver, Fares } from "../../config/profile";
import type { PlaceName } from "../../domain/types";
import { el } from "../../ui/dom";
import type { AutomationRunner } from "../runner";
import { field, map, openApp, optionRow } from "./appShell";

export async function quote(
  layer: HTMLElement,
  run: AutomationRunner,
  destination: PlaceName,
  fares: Fares,
  signal: AbortSignal,
  status: (t: string) => void,
): Promise<void> {
  const body = openApp(layer, "Rapido", "rapido");
  const results = el("div", { class: "mlist" });
  body.append(field("Pickup", "rPickup", "Home"), field("Drop", "rDest", "Where to?"), results, map());
  layer.querySelector("#rPickup")?.classList.remove("mph");
  await run.sleep(650, signal);

  status(`Searching for ${destination}…`);
  await run.tap(layer.querySelector("#rDestField"), signal);
  await run.typeInto(layer.querySelector<HTMLElement>("#rDest"), destination, signal);
  const suggestion = optionRow(destination, "Hyderabad", "");
  results.replaceChildren(suggestion);
  await run.sleep(450, signal);
  await run.tap(suggestion, signal);

  status("Checking fares…");
  const auto = optionRow("Auto", "3 min away", `₹${fares.auto}`, "rAuto");
  body.replaceChildren(
    field("Drop", "rDrop", destination),
    map(),
    optionRow("Bike", "2 min away", `₹${fares.bike}`),
    auto,
    optionRow("Cab", "6 min away", `₹${fares.auto * 2 - 14}`),
    el("button", { class: "mbtn", id: "rBook", type: "button", tabindex: "-1" }, "Book Auto"),
  );
  layer.querySelector("#rDrop")?.classList.remove("mph");
  await run.sleep(500, signal);
  await run.tap(auto, signal);
  auto.classList.add("sel");
  await run.sleep(300, signal);
}

export async function book(
  layer: HTMLElement,
  run: AutomationRunner,
  destination: PlaceName,
  fare: number,
  driver: Driver,
  etaMinutes: number,
  signal: AbortSignal,
  status: (t: string) => void,
): Promise<void> {
  status("Booking your auto…");
  await run.tap(layer.querySelector("#rBook"), signal);
  const body = layer.querySelector(".mbody");
  body?.replaceChildren(
    el("div", { class: "mspin" }),
    el("p", { class: "mcenter" }, "Finding a driver near you…"),
    map(),
  );
  await run.sleep(1400, signal);
  const assigned = optionRow(`${driver.name} is on the way`, `${driver.plate}, auto`, `${etaMinutes} min`);
  assigned.classList.add("sel");
  body?.replaceChildren(map(), assigned, optionRow("Drop", destination, `₹${fare}`));
}
