const PATHS = {
  rapido:
    '<circle cx="6.5" cy="17" r="2.5"/><circle cx="17.5" cy="17" r="2.5"/><path d="M9 17h6l-3-7H9m6 0h3l2 7"/>',
  youtube: '<rect x="3" y="6" width="18" height="12" rx="3"/><path d="m10 9.5 5 2.5-5 2.5z"/>',
  whatsapp: '<path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.2-4.5A9 9 0 1 1 21 12z"/>',
  phone:
    '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  messages: '<path d="M4 5h16v11H8l-4 4z"/>',
  send: '<path d="m3 11 18-8-8 18-2-8z"/>',
  end: '<path d="M3 15c5-5 13-5 18 0l-3 3-3-2v-3a12 12 0 0 0-6 0v3l-3 2z" fill="currentColor"/>',
} as const;

export type IconName = keyof typeof PATHS;

/** Static, trusted SVG markup only. Never pass user data here. */
export function svgIcon(name: IconName, className?: string): HTMLElement {
  const wrap = document.createElement("span");
  if (className) wrap.className = className;
  wrap.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name]}</svg>`;
  return wrap;
}
