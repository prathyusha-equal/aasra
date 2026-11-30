import { byId } from "./dom";

const TOAST_MS = 2600;

/** Home screen behaviour: app icons explain that Amma just asks Aasra instead. */
export function bindHomeScreen(onGoHome: () => void): void {
  const toast = byId("homeToast");
  let timer: ReturnType<typeof setTimeout> | undefined;
  document.querySelectorAll<HTMLElement>(".app[data-app]").forEach((icon) =>
    icon.addEventListener("click", () => {
      toast.textContent = `Amma doesn’t need to find ${icon.dataset.app}. She just taps the Aasra button and asks.`;
      toast.classList.add("show");
      clearTimeout(timer);
      timer = setTimeout(() => toast.classList.remove("show"), TOAST_MS);
    }),
  );

  const nav = document.querySelector<HTMLElement>("#colUser .gnav");
  if (nav) {
    nav.style.pointerEvents = "auto";
    nav.style.cursor = "pointer";
    nav.title = "Home";
    nav.addEventListener("click", onGoHome);
  }
}

/** Keeps app content visible above the overlay when the overlay is expanded. */
export function syncAppPadding(appLayer: HTMLElement, overlay: HTMLElement): void {
  const body = appLayer.querySelector<HTMLElement>(".mbody");
  if (!body) return;
  const covered = overlay.classList.contains("open") && !overlay.classList.contains("mini");
  body.style.paddingBottom = covered ? `${overlay.offsetHeight + 40}px` : "28px";
}
