import { el } from "../../ui/dom";
import type { AutomationRunner } from "../runner";
import { field, openApp } from "./appShell";

const TOTAL_SECONDS = 592;
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export async function play(
  layer: HTMLElement,
  run: AutomationRunner,
  title: string,
  signal: AbortSignal,
  status: (t: string) => void,
): Promise<void> {
  const body = openApp(layer, "YouTube", "youtube");
  const results = el("div", { class: "mlist" });
  body.append(field(null, "ySearch", "Search YouTube"), results);
  await run.sleep(600, signal);

  status(`Searching for ${title}…`);
  await run.tap(layer.querySelector("#ySearchField"), signal);
  await run.typeInto(layer.querySelector<HTMLElement>("#ySearch"), title, signal);
  const videos = [title, `${title} (Full)`, `${title} with lyrics`].map((t, i) =>
    el(
      "div",
      { class: "mvid" },
      el("span", { class: "mthumb" }),
      el("div", null, el("div", { class: "mt" }, t), el("small", null, `${i + 3} crore views`)),
    ),
  );
  results.replaceChildren(...videos);

  status("Playing the top result…");
  await run.sleep(600, signal);
  await run.tap(videos[0] ?? null, signal);
  renderPlayer(body, title, signal);
}

function renderPlayer(body: HTMLElement, title: string, signal: AbortSignal): void {
  const progress = el("i");
  const clock = el("small", { class: "mtime" }, `0:00 / ${fmt(TOTAL_SECONDS)}`);
  const pause = el("button", { class: "mpause", type: "button", "aria-label": "Pause" }, "❚❚");
  const player = el(
    "div",
    { class: "mplayer playing" },
    el("span", { class: "meq" }, el("i"), el("i"), el("i"), el("i"), el("i")),
  );
  body.replaceChildren(
    player,
    el("div", { class: "mprog" }, progress),
    el("div", { class: "mnow" }, el("div", null, el("div", { class: "mt" }, title), clock), pause),
  );

  let seconds = 0;
  let playing = true;
  pause.addEventListener("click", () => {
    playing = !playing;
    pause.textContent = playing ? "❚❚" : "▶";
    pause.setAttribute("aria-label", playing ? "Pause" : "Play");
    player.classList.toggle("playing", playing);
  });
  const tick = setInterval(() => {
    if (signal.aborted || !progress.isConnected) return clearInterval(tick);
    if (!playing) return;
    seconds = Math.min(TOTAL_SECONDS, seconds + 1);
    progress.style.width = `${(seconds / TOTAL_SECONDS) * 100}%`;
    clock.textContent = `${fmt(seconds)} / ${fmt(TOTAL_SECONDS)}`;
  }, 1000);
}
