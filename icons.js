const shapes = {
  sliders:'<path d="M3 6h7m5 0h6M3 12h2m5 0h11M3 18h11m5 0h2"/><circle cx="12.5" cy="6" r="2.2"/><circle cx="7.5" cy="12" r="2.2"/><circle cx="16.5" cy="18" r="2.2"/>',
  home:'<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
  pill:'<path d="m8.3 19.7 11.4-11.4a5.6 5.6 0 0 0-8-8L.4 11.6" opacity="0"/><path d="M5 19a5.4 5.4 0 0 1 0-7.6l6.4-6.4a5.4 5.4 0 0 1 7.6 7.6L12.6 19a5.4 5.4 0 0 1-7.6 0Z"/><path d="m8.5 8.5 7 7"/>',
  box:'<path d="m3 7 9-5 9 5v10l-9 5-9-5Z"/><path d="m3 7 9 5 9-5M12 12v10M7.5 4.5l9 5"/>',
  history:'<path d="M3.1 11a9 9 0 1 1 1.7 6.1M3 5v6h6M12 7v5l3 2"/>',
  book:'<path d="M3 4c3-1 6-.7 9 1.5C15 3.3 18 3 21 4v15c-3-1-6-.6-9 1.5C9 18.4 6 18 3 19ZM12 5.5v15"/>',
  user:'<circle cx="12" cy="8" r="3.3"/><path d="M5 20c.3-4 2.8-6.2 7-6.2s6.7 2.2 7 6.2"/>',
  building:'<path d="M3 21h18M5 21V6l7-3 7 3v15M10 21v-5h4v5M10 9h4M12 7v4"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18"/>',
  menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',close:'<path d="m6 6 12 12m0-12L6 18"/>',
  queue:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v3H9zM8.5 11H16m-7.5 4H14"/>',
  check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 2.7 2.8 5.8-6"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  layers:'<path d="m3 8 9-5 9 5-9 5Zm0 5 9 5 9-5m-18 5 9 5 9-5"/>',
  clipboard:'<rect x="4.5" y="4.5" width="15" height="17" rx="2.5"/><rect x="9" y="2.5" width="6" height="4" rx="1.3"/><path d="M8 12h8m-8 4h5"/>',
  flask:'<path d="M8 3h8m-6 0v6L4 19c-.5 1 .3 2 1.5 2h13c1.2 0 2-1 1.5-2L14 9V3M7.5 15h9"/>',
  bag:'<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m-7 7h6m-3-3v6"/>',
  location:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  shield:'<path d="m12 2 8 3v6c0 5-4 8.8-8 11-4-2.2-8-6-8-11V5z"/><path d="m8.5 12.2 2.3 2.3 4.7-5"/>'
};
export function icon(name,size=20){return '<svg class="ico" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(shapes[name]||'')+'</svg>'}
