const paths: Record<string, string> = {
  fullscreen: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  gear: '<path d="M12 8.3a3.7 3.7 0 1 0 0 7.4 3.7 3.7 0 0 0 0-7.4Z"/><path d="m10 2-.6 2.5-2 .9-2.3-1.1-2 2 1.1 2.3-.9 2L1 11v2l2.3.5.9 2-1.1 2.3 2 2 2.3-1.1 2 .9.6 2.4h3l.6-2.4 2-.9 2.3 1.1 2-2-1.1-2.3.9-2L22 13v-2l-2.3-.5-.9-2 1.1-2.3-2-2-2.3 1.1-2-.9L13 2z"/>',
  monitor: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>',
  speaker: '<path d="M4 9v6h4l5 4V5L8 9H4zm12 0a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10"/>',
  mute: '<path d="M4 9v6h4l5 4V5L8 9H4zm12 1 4 4m0-4-4 4"/>',
  mouse: '<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 7v3"/>',
  chip: '<rect x="5" y="5" width="14" height="14" rx="3"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 2v3m6-3v3m-6 14v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"/>',
  sliders: '<path d="M5 3v5m0 4v9M12 3v10m0 4v4m7-18v3m0 4v11M2 8h6m1 9h6m1-11h6"/>',
  trophy: '<path d="M8 4h8v7a4 4 0 0 1-8 0V4Zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 3v4m-4 1h8"/>',
  lock: '<rect x="6.5" y="10" width="11" height="9" rx="2"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>',
  reset: '<path d="M4 11a8 8 0 1 1 2 6m-2-6V5m0 6h6"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  eye: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/>',
  spark: '<path d="M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10Z"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
  moon: '<path d="M20.5 15.5a9 9 0 0 1-12-12 9 9 0 1 0 12 12Z"/>',
}
export function icon(name: string, size = 20): string {
  return '<svg aria-hidden="true" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' + (paths[name] ?? '') + '</svg>'
}
