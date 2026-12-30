/* Icons, bank symbols and illustrations. All drawn for this prototype. */

const ICONS = {
  home: '<path d="M4 11l8-7 8 7v8a1.5 1.5 0 0 1-1.5 1.5h-3.5v-6h-6v6H5.5A1.5 1.5 0 0 1 4 19z"/>',
  compare: '<rect x="3.5" y="4" width="7" height="16" rx="2"/><rect x="13.5" y="4" width="7" height="16" rx="2"/><path d="M6 8.5h2M16 8.5h2M6 12h2M16 12h2"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  chat: '<path d="M5.5 4h13A2.5 2.5 0 0 1 21 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-5 4.5V16h-.5A2.5 2.5 0 0 1 3 13.5v-7A2.5 2.5 0 0 1 5.5 4z"/><path d="M8 10h.01M12 10h.01M16 10h.01"/>',
  speech: '<path d="M4.5 4h9A1.5 1.5 0 0 1 15 5.5v5a1.5 1.5 0 0 1-1.5 1.5H8l-3 3v-3h-.5A1.5 1.5 0 0 1 3 10.5v-5A1.5 1.5 0 0 1 4.5 4z"/><path d="M18 9h1.5a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-1.5 1.5H19v3l-3-3h-3a1.5 1.5 0 0 1-1.5-1.5V15"/>',
  credit: '<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M2.5 10h19M6.5 15h4"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h.01M12 14h.01M16 14h.01"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  tick: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  cross: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  alert: '<path d="M12 4.5v9M12 18.5v.01"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  walk: '<circle cx="13" cy="4.5" r="1.7"/><path d="M9 21l2.5-6 3 2.5V21M7.5 12l2-4 4-.5 2 3.5 3 1M12 8l-1 6"/>',
  send: '<path d="M4 12l16-7.5L15 20l-3.5-6.5zM11.5 13.5L20 4.5"/>',
  plane: '<path d="M20.5 3.5c-1-1-2.5-.8-3.5.2L13.5 7 5 5 3.5 6.5l7 3.5-3 3.5-2.7-.5L3.5 14.5l3.5 2 2 3.5 1.5-1.3-.5-2.7 3.5-3 3.5 7L18.5 18.5l-2-8.5 3.5-3.5c1-1 1.5-2 .5-3z"/>',
  school: '<path d="M12 4L2 9l10 5 10-5z"/><path d="M6 11.5V16c1.5 2 10.5 2 12 0v-4.5M22 9v5.5"/>',
  bank: '<path d="M4 9l8-5 8 5zM5.5 9v8M10 9v8M14 9v8M18.5 9v8M4 20h16"/>',
  passport: '<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><circle cx="12" cy="10" r="3.6"/><path d="M8.4 10h7.2M12 6.4c-2 2.2-2 5 0 7.2 2-2.2 2-5 0-7.2M9 17.5h6"/>',
  permit: '<path d="M6.5 2.5H15l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V4a1.5 1.5 0 0 1 1.5-1.5z"/><path d="M15 2.5v4h4M8.5 11h7M8.5 14.5h3.5"/><circle cx="15" cy="17" r="1.5"/>',
  letter: '<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M3.5 7l8.5 6.5L20.5 7"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="3"/><circle cx="7.8" cy="10.5" r="1.9"/><path d="M5 16c.4-2 5.2-2 5.6 0M14 10h4.5M14 14h4.5"/>',
  copies: '<rect x="3" y="7" width="12" height="14" rx="2"/><path d="M8 7V4.5A1.5 1.5 0 0 1 9.5 3h10A1.5 1.5 0 0 1 21 4.5v11a1.5 1.5 0 0 1-1.5 1.5H15"/>',
  person: '<circle cx="12" cy="8" r="4.2"/><path d="M4.2 20.5c.7-4.3 3.9-6.3 7.8-6.3s7.1 2 7.8 6.3"/>',
  bookmark: '<path d="M7 3.5h10a1.5 1.5 0 0 1 1.5 1.5v15.5L12 16l-6.5 4.5V5A1.5 1.5 0 0 1 7 3.5z"/>',
  list: '<rect x="4.5" y="3.5" width="15" height="17.5" rx="2.5"/><path d="M8 9l1.2 1.2L11.5 8M8 15l1.2 1.2L11.5 14M14 9.5h2.5M14 15.5h2.5"/>',
  sliders: '<path d="M3.5 7.5H13M18 7.5h2.5M3.5 16.5H6M11 16.5h9.5"/><circle cx="15.5" cy="7.5" r="2.5"/><circle cx="8.5" cy="16.5" r="2.5"/>',
  replay: '<path d="M5 12.5a7 7 0 1 0 2.3-5.7L5 9M5 4.5V9h4.5"/>',
  bin: '<path d="M4.5 7h15M9.5 7V4h5v3M6.5 7l1 13.5h9l1-13.5M10.5 11v5.5M13.5 11v5.5"/>',
  leave: '<path d="M13.5 4h-7A1.5 1.5 0 0 0 5 5.5v13A1.5 1.5 0 0 0 6.5 20h7M10 12h10.5M17 8.5l3.5 3.5-3.5 3.5"/>',
  expired: '<path d="M19 11V5a2.5 2.5 0 0 0-2.5-2.5h-9A2.5 2.5 0 0 0 5 5v14a2.5 2.5 0 0 0 2.5 2.5H11"/><circle cx="17.5" cy="17.5" r="4.5"/><path d="M17.5 15v2.7l1.7 1"/><circle cx="12" cy="8.5" r="2.5"/>',
};
const icon = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

/* Bank symbols: a maple seed, aurora ribbons, lake waves and a pine */
const MARKS = {
  mapleKey: '<path fill="currentColor" stroke="none" d="M12 6.5c1.7 0 2.8 1.2 2.8 2.7 0 .8-.3 1.4-.8 1.9 3.5 1.2 6.5 4.7 7 9.4-4.6 0-8-2.7-9-6.7-1 4-4.4 6.7-9 6.7.5-4.7 3.5-8.2 7-9.4-.5-.5-.8-1.1-.8-1.9 0-1.5 1.1-2.7 2.8-2.7z"/><path d="M12 7V3"/>',
  aurora: '<path d="M5 19.5c0-6.5 3.2-7 3.2-14.5M11 20.5c0-7.5 3.2-8.5 3.2-17M17 19.5c0-5.5 3-6.5 3-12.5"/>',
  waves: '<path fill="currentColor" stroke="none" d="M6.5 11.5a5.5 5.5 0 0 1 11 0z"/><path d="M3 15.2c3-2.4 6 2.4 9 0s6 2.4 9 0M3 19.7c3-2.4 6 2.4 9 0s6 2.4 9 0"/>',
  pine: '<path fill="currentColor" d="M12 3.5l4.5 6h-2.3l4 6.5H5.8l4-6.5H7.5z"/><path d="M12 16v4.5"/>',
};
const mark = (bank, cls = '') => `<span class="mark ${cls}" style="--shade:${bank.shade}"><svg viewBox="0 0 24 24" aria-hidden="true">${MARKS[bank.mark]}</svg></span>`;

/* The goose: a traveller who has just landed too */
const goose = (place, holding = '') => `
<g transform="${place}">
  <path d="M82 176v27M108 174v29" stroke="#E8743F" stroke-width="6" stroke-linecap="round"/>
  <path d="M70 206c4-7 20-7 26 0zM96 206c4-7 20-7 26 0z" fill="#E8743F"/>
  <path d="M46 128L4 110c-3-1-5 2-3 5l28 42z" fill="#0F2358"/>
  <path d="M26 142c2-34 42-52 80-46 36 6 54 28 48 54-6 24-38 36-72 34-34-2-57-16-56-42z" fill="#6E9BE8"/>
  <path d="M60 180c40 12 88 2 94-30 3-14-2-27-13-37 6 40-30 62-81 67z" fill="#E4EFFF"/>
  <path d="M48 126c26-18 66-12 78 16-18 24-56 26-82 6-5-7-3-16 4-22z" fill="#2F5FC4"/>
  <path d="M62 136c18 9 38 8 54-2M60 150c16 7 32 6 46-1" fill="none" stroke="#6E9BE8" stroke-width="4" stroke-linecap="round"/>
  <path d="M136 126c16-20 8-44 12-68" fill="none" stroke="#0F2358" stroke-width="29" stroke-linecap="round"/>
  <ellipse cx="153" cy="48" rx="25" ry="21" fill="#0F2358"/>
  <path d="M137 50c2-9 13-9 15 0 1 9-3 18-10 20-5-4-7-13-5-20z" fill="#fff"/>
  <path d="M173 38c10 1 20 5 25 10-5 6-15 9-25 9z" fill="#FF9166"/>
  <circle cx="163" cy="43" r="3.8" fill="#fff"/><circle cx="164" cy="43.5" r="1.9" fill="#0F2358"/>
  <path d="M124 106l-20 30c-1 3 0 4 3 5l12 4c3 1 5 0 6-3l12-30z" fill="#E8743F"/>
  <path d="M121 91c10 9 30 10 41 1 3-1 5 0 5 3v12c0 3-1 5-4 6-12 7-31 6-42-2-3-2-4-4-3-7l1-10c0-3 1-4 2-3z" fill="#FF9166"/>
  ${holding}
</g>`;

const SUITCASE = `
<g transform="translate(168 142)">
  <path d="M18 8V-8a5 5 0 0 1 5-5h16a5 5 0 0 1 5 5V8" fill="none" stroke="#0F2358" stroke-width="5"/>
  <rect y="6" width="62" height="58" rx="11" fill="#1A5CE6"/><path d="M14 6v58M48 6v58" stroke="#0F3FA8" stroke-width="5"/>
  <circle cx="31" cy="28" r="9" fill="#fff"/><path d="M26.5 28.5l3 3 6-6.5" fill="none" stroke="#1A5CE6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="21" y="44" width="20" height="8" rx="4" fill="#FF9166"/>
</g>`;

const tree = (x, y, s, fill) => `<path transform="translate(${x} ${y}) scale(${s})" fill="${fill}" d="M0-46c1 0 2 1 3 2l13 20c1 2 0 3-2 3h-4l11 17c1 2 0 4-2 4H3V8h-6V0h-16c-2 0-3-2-2-4l11-17h-4c-2 0-3-1-2-3l13-20c1-1 2-2 3-2z"/>`;

const PICTURES = {
  arrival: `
  <svg class="art" viewBox="0 0 390 288" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <circle cx="330" cy="100" r="58" fill="#FFE3D6"/><circle cx="330" cy="100" r="39" fill="#FF9166"/>
    <path d="M0 170c30-34 58-56 82-56 30 0 40 34 70 34 26 0 44-44 78-44 40 0 58 48 92 48 26 0 46-16 68-26v136H0z" fill="#A8CCF8"/>
    <g fill="#7EAEF2"><rect x="196" y="112" width="26" height="80" rx="5"/><rect x="226" y="86" width="30" height="106" rx="5"/><rect x="260" y="124" width="34" height="70" rx="5"/><rect x="298" y="104" width="24" height="90" rx="5"/><rect x="326" y="132" width="36" height="60" rx="5"/></g>
    <path d="M233 100h6M243 100h6M233 114h6M243 114h6M233 128h6M243 128h6M203 126h5M212 126h5M203 140h5M212 140h5M268 138h6M280 138h6M268 152h6M280 152h6M304 118h5M312 118h5M304 132h5M312 132h5M334 146h6M346 146h6" stroke="#E6F1FF" stroke-width="5" stroke-linecap="round"/>
    <path d="M0 182c60-14 120-4 190-4s130-12 200 2v82H0z" fill="#4C86EA"/>
    <path d="M206 196h48M286 206h60M236 214h26" stroke="#A8CCF8" stroke-width="4" stroke-linecap="round"/>
    <path d="M0 214c70-22 150-20 214 0s116 22 176 6v68H0z" fill="#17327A"/>
    ${tree(26, 214, 1.25, '#0F2358')}${tree(62, 206, .9, '#2F5FC4')}${tree(362, 226, 1.1, '#0F2358')}${tree(332, 230, .75, '#2F5FC4')}
    <g fill="#fff"><path d="M24 74a16 16 0 0 1 30-8 13 13 0 0 1 22 9 10 10 0 0 1-2 19H26a10 10 0 0 1-2-20z"/><path transform="translate(-84 -10)" d="M196 46a11 11 0 0 1 21-5 9 9 0 0 1 15 6 7 7 0 0 1-1 13h-34a7 7 0 0 1-1-14z" opacity=".85"/></g>
    <path d="M226 78c24-2 44-9 60-20" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="1 10" stroke-linecap="round"/>
    <path transform="translate(292 44) rotate(-16)" fill="#17327A" d="M2 14l26-3 10-11h7l-5 11 12-1c5 0 8 2 8 4s-3 4-8 4l-12-1 5 11h-7L28 18 4 20z"/>
    ${goose('translate(48 40)', SUITCASE)}
  </svg>`,

  papers: `
  <svg class="art" viewBox="0 0 150 96" aria-hidden="true">
    <g transform="rotate(-7 40 50)"><rect x="12" y="12" width="52" height="70" rx="8" fill="#17327A"/><circle cx="38" cy="40" r="12" fill="none" stroke="#FF9166" stroke-width="3"/><path d="M26 40h24M38 28c-6 7-6 17 0 24 6-7 6-17 0-24M28 66h20" fill="none" stroke="#FF9166" stroke-width="3" stroke-linecap="round"/></g>
    <g transform="rotate(6 108 56)"><rect x="74" y="34" width="66" height="44" rx="8" fill="#fff" stroke="#A8CCF8" stroke-width="3"/><circle cx="90" cy="51" r="6" fill="#6E9BE8"/><path d="M80 68c1-12 19-12 20 0z" fill="#6E9BE8"/><path d="M108 50h22M108 60h14" stroke="#A8CCF8" stroke-width="5" stroke-linecap="round"/></g>
    <circle cx="62" cy="20" r="13" fill="#1A5CE6" stroke="#fff" stroke-width="3"/><path d="M56 20.5l4.5 4.5 8-9" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="134" cy="32" r="13" fill="#A33D14" stroke="#fff" stroke-width="3"/><path d="M129.5 27.5l9 9M138.5 27.5l-9 9" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`,

  hello: `
  <svg class="art" viewBox="0 0 358 176" aria-hidden="true">
    <path d="M0 150c60-22 120-24 190-10s120 8 168-6v42H0z" fill="#A8CCF8"/>
    ${goose('translate(8 -2) scale(.82)')}
    <path d="M206 22h104a22 22 0 0 1 22 22v24a22 22 0 0 1-22 22h-82l-28 20 6-22a22 22 0 0 1-22-22V44a22 22 0 0 1 22-22z" fill="#fff"/>
    <path d="M208 48h98M208 66h62" stroke="#A8CCF8" stroke-width="8" stroke-linecap="round"/>
    <path d="M262 112h62a16 16 0 0 1 16 16v8a16 16 0 0 1-16 16h-62a16 16 0 0 1-16-16v-8a16 16 0 0 1 16-16z" fill="#1A5CE6"/>
    <path d="M270 132h.01M293 132h.01M316 132h.01" stroke="#fff" stroke-width="10" stroke-linecap="round"/>
  </svg>`,

  ready: `
  <svg class="art" viewBox="0 0 358 200" aria-hidden="true">
    <circle cx="252" cy="82" r="58" fill="#FFE3D6"/>
    <path d="M0 176c70-24 150-24 214-8s100 8 144-4v36H0z" fill="#A8CCF8"/>
    ${goose('translate(70 -6) scale(.9)')}
    <g transform="rotate(7 262 116)"><rect x="216" y="86" width="96" height="62" rx="11" fill="#1A5CE6"/><path d="M216 106h96" stroke="#0F2358" stroke-width="11"/><path d="M228 132h26" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="296" cy="131" r="8" fill="#FF9166"/></g>
    <g stroke-width="7" stroke-linecap="round"><path d="M42 40l8 10M326 34l-8 10" stroke="#FF9166"/><path d="M72 18l3 12M290 14l-3 12M30 84h12M334 84h-12" stroke="#1A5CE6"/></g>
  </svg>`,

  'name-tag': `
  <svg class="art" viewBox="0 0 358 200" aria-hidden="true">
    <circle cx="86" cy="78" r="50" fill="#FFE3D6"/>
    <path d="M0 176c70-24 150-24 214-8s100 8 144-4v36H0z" fill="#A8CCF8"/>
    ${goose('translate(22 -6) scale(.9)')}
    <path d="M236 0l26 62M308 0l-26 62" stroke="#1A5CE6" stroke-width="7"/>
    <rect x="214" y="58" width="116" height="102" rx="16" fill="#fff"/><path d="M214 88V74a16 16 0 0 1 16-16h84a16 16 0 0 1 16 16v14z" fill="#1A5CE6"/><path d="M262 72h20" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
    <text x="272" y="124" text-anchor="middle" font-family="Gabarito, sans-serif" font-size="30" font-weight="500" fill="#12244F">Sam</text>
    <path d="M244 142h56" stroke="#FF9166" stroke-width="7" stroke-linecap="round"/>
  </svg>`,

  calendar: `
  <svg class="art" viewBox="0 0 358 200" aria-hidden="true">
    <path d="M0 176c70-24 150-24 214-8s100 8 144-4v36H0z" fill="#A8CCF8"/>
    ${goose('translate(16 -6) scale(.9)')}
    <rect x="206" y="44" width="122" height="112" rx="16" fill="#fff"/><path d="M206 78V60a16 16 0 0 1 16-16h90a16 16 0 0 1 16 16v18z" fill="#1A5CE6"/>
    <path d="M236 34v20M298 34v20" stroke="#0F2358" stroke-width="7" stroke-linecap="round"/>
    <path d="M230 100h.01M254 100h.01M279 100h.01M304 100h.01M230 120h.01M279 120h.01M304 120h.01M230 140h.01M254 140h.01" stroke="#A8CCF8" stroke-width="12" stroke-linecap="round"/><circle cx="254" cy="120" r="10" fill="#FF9166"/>
  </svg>`,

  map: `
  <svg class="art" viewBox="0 0 360 330" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path fill="#E3EEFD" d="M0 0h360v330H0z"/>
    <path d="M0 268c50-20 90 4 140-6s70-46 124-44 66-20 96-26v138H0z" fill="#8FBDF5"/>
    <path d="M34 300h34M96 292h26M206 288h40M276 262h36M300 298h32" stroke="#C9E0FC" stroke-width="5" stroke-linecap="round"/>
    <path d="M0 24h86a14 14 0 0 1 14 14v52a14 14 0 0 1-14 14H0z" fill="#C5DBF8"/>
    <rect x="236" y="118" width="80" height="62" rx="16" fill="#C5DBF8"/>
    <g fill="none" stroke="#fff" stroke-linecap="round"><path d="M-10 128c80-8 150 10 220 4s110-22 160-18M160-10c-8 70 6 130-6 190s-24 60-30 84" stroke-width="17"/><path d="M-10 212c60 0 110-14 160-14s60 16 104 8M60 128c-4 40 6 66 2 96M238-10c-6 50 4 90 0 138" stroke-width="10"/></g>
    <path d="M360 60C300 74 262 70 214 96S120 176-10 172" fill="none" stroke="#6E9BE8" stroke-width="4" stroke-dasharray="10 7"/>
    <g fill="#fff"><rect x="176" y="24" width="38" height="34" rx="7"/><rect x="178" y="152" width="30" height="28" rx="7"/><rect x="84" y="146" width="34" height="30" rx="7"/><rect x="14" y="148" width="28" height="42" rx="7"/></g>
    <path d="M186 36h6M198 36h6M186 47h6M198 47h6M187 163h5M196 163h5M92 158h6M104 158h6M22 160h5M30 160h5M22 172h5M30 172h5" stroke="#A8CCF8" stroke-width="5" stroke-linecap="round"/>
    ${tree(262, 170, .62, '#6E9BE8')}${tree(286, 172, .8, '#4C86EA')}${tree(18, 92, .6, '#6E9BE8')}
    <path transform="translate(306 84) rotate(20) scale(.8)" fill="#17327A" d="M2 14l26-3 10-11h7l-5 11 12-1c5 0 8 2 8 4s-3 4-8 4l-12-1 5 11h-7L28 18 4 20z"/>
    <g transform="translate(222 290)"><path d="M-22 0h44l-7 13h-30z" fill="#17327A"/><path d="M-2-4v-28l19 24z" fill="#fff"/></g>
    <g transform="translate(134 126)"><circle r="17" fill="#FF9166" opacity=".35"/><circle r="9" fill="#E8743F" stroke="#fff" stroke-width="3.5"/><text y="31" text-anchor="middle" font-size="15" font-weight="500" fill="#12244F" stroke="#E3EEFD" stroke-width="5" stroke-linejoin="round" paint-order="stroke" font-family="Figtree, sans-serif">You</text></g>
  </svg>`,

  face: `
  <svg class="art" viewBox="112 14 92 92" aria-hidden="true"><path fill="#CFE3FF" d="M100 0h110v120H100z"/>${goose('translate(0 0)')}</svg>`,
};
const picture = (name, label) => `<div class="picture ${name}" data-label="${label}">${PICTURES[name]}</div>`;
