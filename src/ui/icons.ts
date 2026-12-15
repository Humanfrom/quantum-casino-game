import { t, type Message } from "../i18n";
const paths = {
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M5 6h14M5 18h14"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  start: '<path d="M6 4v16l14-8Z" fill="currentColor"/>',
  levels: '<path d="m12 2 10 5-10 5L2 7Zm-10 10 10 5 10-5M2 17l10 5 10-5"/>',
  settings:
    '<path d="M10 2h4l.7 2.6 2 .95 2.6-.8 2 3.5-2 2v3.5l2 2-2 3.5-2.6-.8-2 .95L14 22h-4l-.7-2.6-2-.95-2.6.8-2-3.5 2-2v-3.5l-2-2 2-3.5 2.6.8 2-.95Z"/><circle cx="12" cy="12" r="3.4"/>',
  exit: '<path d="M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5m0-9h11m-5-5 5 5-5 5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6.5V12l4 2"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  chevron: '<path d="m7 9 5 5 5-5"/>',
  chevrons: '<path d="m3 6 6 6-6 6m6-12 6 6-6 6m6-12 6 6-6 6"/>',
  undo: '<path d="m8 4-6 6 6 6M2 10h12a7 7 0 0 1 7 7v2"/>',
  reset: '<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
  sound: '<path d="m11 4-6 5H2v6h3l6 5V4Zm4 4a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  muted: '<path d="m11 4-6 5H2v6h3l6 5V4Zm5 5 6 6m0-6-6 6"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1.5.7-1.5 1-1.5 3m0 3v.1"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  trash: '<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
  wave: '<path d="M1 12h3c3 0 3-9 6-9s2 18 5 18 3-9 5-9h3"/>',
  history: '<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7m2-4v6l4 2"/>',
  cards:
    '<rect x="8" y="4" width="12" height="16" rx="2" transform="rotate(13 14 12)"/><path d="m8 5-4 1a2 2 0 0 0-1.5 2.3l2 10A2 2 0 0 0 7 20l3-.5"/>',
  power: '<path d="M12 2v10m5-7a9 9 0 1 1-10 0" stroke-width="2.5"/>',
  bolt: '<path d="M14 1 3.5 14H11l-1 9 10.5-13H13Z" fill="currentColor" stroke-width="1.1"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>',
  circuit:
    '<path d="m8 6 8 1m-8 9 9-7m-9 9 8 1"/><circle cx="5" cy="5" r="3"/><circle cx="19" cy="7" r="3"/><circle cx="5" cy="18" r="3"/><circle cx="19" cy="19" r="2.5"/>',
  expand: '<path d="M14 4h6v6M4 14v6h6M20 4l-6 6M4 20l6-6"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  superpose: '<ellipse rx="6.5" ry="8" cx="8.5" cy="12"/><ellipse rx="6.5" ry="8" cx="15.5" cy="12"/>',
  collapse:
    '<path d="m3 3 5 5H4m4 0V4m13-1-5 5V4m0 4h4M3 21l5-5H4m4 0v4m13 1-5-5v4m0-4h4"/><circle cx="12" cy="12" r="1.5"/>',
  shiftPhase: '<path d="M1 8c4-10 7 18 11 8S19-2 23 8M1 16c4 10 7-18 11-8s7 18 11 8"/>',
  evolve: '<path d="M20 10a8 8 0 1 0-2 8M20 5v5h-5M12 7v5l3 2"/>',
  atom: '<ellipse cx="12" cy="12" rx="4" ry="10.6" transform="rotate(45 12 12)"/><ellipse cx="12" cy="12" rx="4" ry="10.6" transform="rotate(-45 12 12)"/><circle cx="12" cy="12" r="1"/>',
  check: '<path d="m4 13 5 5L20 6"/>',
  input: '<path d="M14 4h6v16h-6M2 12h13m-5-5 5 5-5 5"/>'
};

export type IconName = keyof typeof paths;
export const icon = (name: IconName, className = "") =>
  `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;

export const logo = `<svg class="logo" viewBox="0 0 50 50" fill="none" aria-hidden="true">
  <g stroke="currentColor" stroke-width="2.4">
    ${[0, 60, 120].map((angle) => `<ellipse rx="21.5" ry="9.5" cx="25" cy="25" transform="rotate(${angle} 25 25)"/>`).join("")}
  </g><circle cx="25" cy="25" r="4.4" fill="currentColor"/></svg>`;

export const iconButton = (name: IconName, title: Message, command: string = name) =>
  `<button class="round-icon" type="button" data-command="${command}" data-tip="${title}" title="${t(title)}" aria-label="${t(title)}">${icon(name)}</button>`;
