const s = (d: string, fill = 'none'): string =>
  `<svg viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICONS = {
  play: s('<path d="M7 5l12 7-12 7z"/>', 'currentColor'),
  pause: s('<path d="M8 5v14M16 5v14"/>'),
  plus: s('<path d="M12 5v14M5 12h14"/>'),
  list: s('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>'),
  yarn: s('<circle cx="12" cy="12" r="8.5" fill="#f0654a"/><path d="M5.5 8.5c5-3 9-1.5 12.5 2M6 16c4-3 8-2 11.5.5M11 4c-2.5 5-2 11 1.5 16" stroke-width="1.7"/>'),
  fish: s('<path d="M3 12c3-5 10-6 14-1l4-3v8l-4-3c-4 5-11 4-14-1z" fill="#8fd0c9"/><path d="M8 11.5h.01"/>'),
  up: s('<path d="M12 19V6M6 11l6-6 6 6"/>'),
  down: s('<path d="M12 5v13M6 13l6 6 6-6"/>'),
  check: s('<path d="M5 13l5 5L19 7"/>'),
  edit: s('<path d="M4 20l1-4L16 5l3 3L8 19z"/>'),
  bin: s('<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>'),
};
