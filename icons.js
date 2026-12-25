const icon = (() => {
  const lines = {
    walletLine:'M20 8H5a2 2 0 0 1 0-4h13v4M3 6v12a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1V9a1 1 0 0 0-1-1Zm1 4h-5a2 2 0 0 0 0 4h5',
    discover: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM16.6 7.4l-2.7 6.5-6.5 2.7 2.7-6.5z',
    plan: 'M8 4H6.5a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h11a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H16M10 2h4a2 2 0 0 1 2 2v2H8V4a2 2 0 0 1 2-2ZM8 13.5l2.8 2.8 5.3-5.6',
    saved: 'M4.5 20.6V5.5a3 3 0 0 1 3-3h9a3 3 0 0 1 3 3v15.1q0 1.5-1.3.7L12 17l-6.2 4.3q-1.3.8-1.3-.7Z',
    profile: 'M16.3 6.7a4.3 4.3 0 1 1-8.6 0 4.3 4.3 0 1 1 8.6 0ZM3.5 20c.4-4 4.6-5.6 8.5-5.6s8.1 1.6 8.5 5.6q.1 1.5-1.7 1.5H5.2q-1.8 0-1.7-1.5Z',
    filter: 'M2.5 4h19l-7.4 8.5v6L10 21v-8.5z',
    search: 'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM16 16l5 5',
    undo: 'M8 4 3 9l5 5M3 9h10c5 0 8 3 8 9v1',
    x: 'M5 5l14 14M19 5 5 19',
    check: 'M3.5 12.5 9 18 20.5 6',
    right: 'M9 5l7 7-7 7', left: 'M15 5l-7 7 7 7',
    down: 'M5 9l7 7 7-7', up: 'M5 15l7-7 7 7',
    external: 'M14 3h7v7M21 3 11 13M10 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',
    calendar: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 10h18M8 3v4m8-4v4',
    history: 'M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v5l3 2',
    lock: 'M7 10V7a5 5 0 0 1 10 0v3M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM12 15v2',
    clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6.5V12l4 2.5',
    pin: 'M20 10c0 5.5-8 12-8 12S4 15.5 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    plus: 'M4 12h16M12 4v16', minus: 'M4 12h16', more: 'M5 12h.1M12 12h.1M19 12h.1',
    edit: 'M4 15 16 3a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-6 1zM14 5l5 5',
    info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6M12 7v.2',
    alert: 'M10.3 4a2 2 0 0 1 3.4 0l8.2 14a2 2 0 0 1-1.7 3H3.8a2 2 0 0 1-1.7-3ZM12 10v4m0 3v.1',
    trash: 'M3 6h18M9 6V3h6v3M5 6l1 14q0 1 1 1h10q1 0 1-1l1-14m-9 4v7m4-7v7',
    eye: 'M2 12Q12-4 22 12 12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
    upload: 'M12 15V3M7 8l5-5 5 5M4 16v4h16v-4',
    bolt: 'M14 2 4 14h7l-1 8 10-12h-7z',
    logout: 'M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5',
    arrow: 'M3 12h18m-7-7 7 7-7 7',
    heart: 'M12 21 3.8 13C-2 6 6.5-1 12 6c5.5-7 14 0 8.2 7z',
    pause: 'M8 5v14M16 5v14',
    sliders: 'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
    shield: 'M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM8.5 12l2.5 2.5 5-5',
    share: 'M12 15V2M7 7l5-5 5 5M7 10H4v11h16V10h-3',
    refresh: 'M21 4v6h-6M3 20v-6h6M21 10A9.2 9.2 0 0 0 4 8m-1 6a9.2 9.2 0 0 0 17 2',
    list: 'M4 6h.2M4 12h.2M4 18h.2M9 6h11M9 12h11M9 18h11',
    layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5'
  };

  const colors = {
    violet: ['baafff', '8a78ff', '624ae2'],
    lilac: ['eee6ff', 'bcabff', '8164ef'],
    shade: ['7864dc', '5442ad', '342379'],
    mint: ['a0ffda', '5ae8b8', '39bf9b'],
    gold: ['fff5ad', 'ffbd51', 'ee832e'],
    red: ['ff9a75', 'f84d4c', 'bc243f'],
    white: ['ffffff', 'fafaff', 'cdc6ff']
  };
  const art = {
    bank: `
      <path fill="@shade" d="M4 11h5v15H4zm9.5 0h5v15h-5zm9.5 0h5v15h-5z"/>
      <path d="M4 13h4v12H4zm9.5 0h4v12h-4zm9.5 0h4v12h-4z"/>
      <path stroke="#e0d9ff" opacity=".42" d="M4.5 14v10m9.5-10v10m9.5-10v10"/>
      <rect x="3" y="24.5" width="26" height="4" rx="2" fill="@shade"/>
      <rect x="1" y="27" width="30" height="4" rx="2"/>
      <path d="M15 1.5q1-.6 2 0l13 7.7c1.7 1 1 3.5-.9 3.5H2.9c-1.9 0-2.6-2.5-.9-3.5z"/>
      <path fill="#fff" opacity=".12" d="M16 1.6v10H2.4q-1.5-.5 0-2z"/>
      <path fill="none" stroke="#ddd5ff" stroke-width=".8" opacity=".73" d="M2 10 15 2.1q1-.6 2 0l9 5.3M2.6 27.6h22"/> `,
    account: `
      <rect x="2" y="4" width="28" height="24.6" rx="4" fill="@shade"/>
      <rect x="2" y="3.6" width="28" height="24" rx="4"/>
      <path fill="#fff" opacity=".13" d="M2 8q0-4.4 4-4.4h18L2 24z"/>
      <path stroke="#e2deff" stroke-width=".8" fill="none" opacity=".72" d="M2.6 9V8q0-3.9 3.8-3.9h19"/>
      <path fill="#242047" d="M30 9v4H7q-1 0-1-1v-2q0-1 1-1z"/>
      <path d="M7.2 17.5h7m-7 4.4h7" stroke="#29214e" stroke-width="2.6" stroke-linecap="round"/>`,
    gift: `
      <path d="M16 8Q8-2 7 5q-1 4 9 3 10 1 9-3-1-7-9 3Z" fill="none" stroke="@gold" stroke-width="2.7"/>
      <path fill="@gold" d="M3 12h26v14q0 2-2 2.5L16 31 5 28.5Q3 28 3 26z"/>
      <path fill="#ffefaf" opacity=".66" d="M7 15h4v15l-4-1zm14 0h4v14l-4 1z"/>
      <path fill="#aa4137" opacity=".36" d="M3 13h26v4l-13 2-13-2z"/>
      <rect x="1" y="8" width="30" height="8" rx="2.5" fill="@gold"/>
      <path fill="#fff7b0" d="M6 16v-2q0-5 9-6h2q9 1 9 6v2h-5q0-6-5-6t-5 6z"/>
      <path fill="@red" d="M12 12q4-6 8 0v18l-4 1-4-1z"/>
      <path fill="#9b1633" opacity=".4" d="M12 16h8v1.5h-8z"/>
      <path fill="#fff" opacity=".22" d="M12 12q2-3 4-3v7h-4zM12 17.5h1V30l-1-.3z"/>
      <path fill="none" stroke="#fffbe0" opacity=".72" d="M1.7 13v-2q0-2.4 2.3-2.4h8m.5 3.5q3.5-5 7 0"/>`,
    verified: `
      <circle cx="16" cy="16.5" r="14.5" fill="#279d89"/>
      <circle cx="16" cy="15.7" r="14.4" fill="@mint"/>
      <path d="M2.5 16A13.5 13.5 0 0 1 25 5.8" stroke="#e1fff1" fill="none" opacity=".62"/>
      <path d="m9.5 16.4 4.6 4.6 8.6-9.4" fill="none" stroke="#a7ffde" stroke-width="3.8" stroke-linejoin="round"/>
      <path d="m9.5 15.6 4.6 4.6 8.6-9.4" fill="none" stroke="#162039" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="square"/>`,
    date: `
      <rect x="2" y="5" width="28" height="25" rx="4"/>
      <rect x="2" y="12" width="28" height="3.4" fill="#292356"/>
      <path fill="#382d71" d="M7 17h4.6v4H7zm7 0h4.6v4H14zm7 0h4.6v4H21zM7 23h4.6v4H7zm7 0h4.6v4H14z"/>
      <path fill="none" stroke="#e2dcff" opacity=".7" d="M2.6 10q0-4.4 4-4.4h19"/>
      <path stroke="#5342b9" stroke-linecap="round" stroke-width="4" d="M9.5 4v4m13-4v4"/>
      <rect x="7.4" y="1" width="3.8" height="8" rx="1.9" fill="@lilac"/>
      <rect x="20.4" y="1" width="3.8" height="8" rx="1.9" fill="@lilac"/>`,
    flag: `
      <path d="M5 5Q11 0 18 4q4 2.5 8 .6 2-1 2 1v13.2q-5 4-11 1-5-3-12 1Z"/>
      <path d="M13 2.5q3 0 7 2.5v16q-4-2-7-2.5z" fill="@shade" opacity=".42"/>
      <path d="M5 5.6q6-5 13-1 4 2.5 9 .4" stroke="#d6ccff" stroke-width=".9" fill="none"/>
      <rect x="4" y="4" width="3.6" height="27" rx="1.8" fill="@lilac"/>
      <path fill="@shade" d="M8 6l3-1v11l-3 1z"/>`,
    bookmarkArt: `
      <path fill="@shade" d="M5 30V7q0-4 4-4h12q4 0 4 4v23q0 2-2 .8l-8-5.5-8 5.5Q5 32 5 30Z"/>
      <path d="M4 28V6q0-4 4-4h12q4 0 4 4v22q0 2-2 .8l-8-5.5-8 5.5Q4 30 4 28Z"/>
      <path fill="#fff" opacity=".15" d="M4 24V6q0-4 4-4h6v15z"/>
      <path fill="none" stroke="#e2d9ff" opacity=".74" d="M4.7 26V6q0-3.3 3.3-3.3h11"/>
      <path fill="@gold" stroke="#fff2b0" stroke-width=".65" d="M24 5c1.3 5.8 1.7 6.1 7.2 7.5C25.7 14 25 14.3 24 20c-1.4-5.7-2.1-6-7.4-7.5C22 11 22.6 10.8 24 5Z"/>`,
    plannerArt: `
      <g transform="rotate(-9 16 16)">
        <rect x="5" y="4" width="23" height="26" rx="4" fill="@shade"/>
        <rect x="4" y="3" width="23" height="26" rx="4"/>
        <rect x="6.4" y="5.5" width="18.2" height="21" rx="2.4" fill="@shade"/>
        <rect x="10.5" y="1" width="10" height="5.8" rx="2" fill="@lilac"/>
        <path d="M9 12.5l1.9 2 3.6-4M9 20.5l1.9 2 3.6-4" stroke="#6dffca" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" fill="none"/>
        <path d="M17.5 13h4m-4 8h4" stroke="#ede9ff" stroke-width="2" stroke-linecap="round"/>
        <path d="M4.6 24V7q0-3.4 3.4-3.4h2" fill="none" stroke="#e3d9ff"/>
      </g>`,
    profileArt: `
      <circle cx="16" cy="16" r="16" fill="@glow"/>
      <circle cx="16" cy="9.8" r="7.1" fill="@shade"/>
      <circle cx="16" cy="9" r="7.1" fill="@lilac"/>
      <path fill="@shade" d="M3.4 27c1-11 24.2-11 25.2 0q.3 4-4 4H7.4q-4.3 0-4-4Z"/>
      <path d="M3.4 26c1-11 24.2-11 25.2 0q.3 4-4 4H7.4q-4.3 0-4-4Z"/>
      <path d="M9.8 9a6.2 6.2 0 0 1 7-6.2M4.3 26q1.3-7 12-7.5" stroke="#f1e9ff" opacity=".77" fill="none" stroke-linecap="round"/>`,
    coin: '<circle cx="16" cy="17" r="14.5" fill="#ca7829"/><circle cx="16" cy="15" r="14" fill="@gold"/><circle cx="16" cy="15" r="11" fill="none" stroke="#fff1b1"/><path d="M20 10q-8-3-8 2c0 4 8 2 8 6q0 5-8 2m4-13v16" fill="none" stroke="#9f5320" stroke-width="2.4" stroke-linecap="round"/>',
    wallet: '<path fill="@shade" d="M2 12Q2 7 6 6l15-4q3-1 3 2v9z"/><path fill="@mint" d="M7 10 25 4v8z"/><rect x="2" y="9" width="27" height="20" rx="4"/><rect x="18" y="15" width="13" height="9" rx="4" fill="@shade"/><circle cx="23" cy="19.5" r="1.7" fill="#fff"/>',
    spark: '<path fill="@white" d="M15 2q1-2 2 0c2 10 3 11 13 13q2 1 0 2c-10 2-11 3-13 13q-1 2-2 0C13 20 12 19 2 17q-2-1 0-2C12 13 13 12 15 2Z"/>'
  };
  let serial = 0;
  return function icon(name, size = 22) {
    const width = Number(size) || 22;
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + width + '" aria-hidden="true" focusable="false"';
    if (!Object.hasOwn(art, name)) {
      const stroke = name === 'more' ? 3.5 : name === 'pause' ? 3 : ['discover', 'saved', 'profile', 'plan'].includes(name) ? 2.25 : 2;
      const path = Object.hasOwn(lines, name) ? lines[name] : lines.info;
      return svg + ' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + stroke + '" stroke-linecap="round" stroke-linejoin="round"><path d="' + path + '"/></svg>';
    }
    const prefix = 'bonus-art-' + (++serial) + '-';
    const body = '<g fill="@violet">' + art[name] + '</g>';
    const defs = new Set();
    const shapes = body.replace(/@(\w+)/g, (_, key) => {
      const id = prefix + key;
      if (key === 'glow') {
        defs.add('<radialGradient id="' + id + '"><stop stop-color="#ab91ff" stop-opacity=".65"/><stop offset="1" stop-color="#8761ff" stop-opacity="0"/></radialGradient>');
        return 'url(#' + id + ')';
      }
      const [a, b, c] = colors[key];
      defs.add('<linearGradient id="' + id + '" x2="85%" y2="100%"><stop stop-color="#' + a + '"/><stop offset=".55" stop-color="#' + b + '"/><stop offset="1" stop-color="#' + c + '"/></linearGradient>');
      return 'url(#' + id + ')';
    });
    return svg + ' viewBox="0 0 32 32"><defs>' + [...defs].join('') + '</defs>' + shapes + '</svg>';
  };
})();
