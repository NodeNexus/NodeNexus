// board.mjs: draws the board at the top of the profile. The pins come from pins.mjs, and the screen shows
// PocketOS, filmed from the real firmware.

import { readFileSync } from 'node:fs';
import { GROUPS, LEFT, RIGHT } from './pins.mjs';
import { silk } from './silk.mjs';

const read = name => readFileSync(new URL(name, import.meta.url));
const data = (name, type) => `data:${type};base64,${read(name).toString('base64')}`;
const escape = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const round = n => +n.toFixed(2);

// About how wide a text is, for a font size of 1
const wide1 = text => [...text].reduce((sum, c) => sum + (/[ilj.,'I|]/.test(c) ? 0.23 : /[ftr ()-]/.test(c) ? 0.31 : /[mwMW&]/.test(c) ? 0.72 : /[A-Z]/.test(c) ? 0.52 : 0.475), 0);

const LIGHT = 'text{fill:#3D444D}.gap{fill:#FFF}.wire{stroke:#30363D}.box{stroke:none}';
const DARK  = 'text{fill:#D1D7E0}.gap{fill:#0D1117}.wire,.box{stroke:#59636E}';
const MASK = '#0F5A40', MASK_EDGE = '#0A3F2D', TRACE = '#19694C', GOLD = '#E3B25A', GOLD_EDGE = '#A97B2B', STEEL = '#C3CAD1', STEEL_EDGE = '#8A939C';

// ---- The screen

const film = JSON.parse(read('pocketos.json'));
const FILM_MS = film.shots.reduce((sum, [ms]) => sum + ms, 0);
const STILL = film.shots.findIndex(([, scene]) => scene === 'pet');           // for people who switched animations off
const place = n => `translate(${-(n % film.per) * 128}px,${-Math.floor(n / film.per) * 128}px)`;

function filmStyle() {
  let at = 0;
  const steps = film.shots.map(([ms], n) => { const step = `${round(at / FILM_MS * 100)}%{transform:${place(n)}}`; at += ms; return step; });
  return `.film{transform:${place(STILL)};animation:film ${FILM_MS / 1000}s step-end infinite}@keyframes film{${steps.join('')}}`;
}

function screen(x, y, size) {
  const sheet = 128 * film.per, rows = Math.ceil(film.shots.length / film.per);
  return `<rect x="${x - 8}" y="${y - 8}" width="${size + 16}" height="${size + 28}" rx="5" fill="#0A0C0F" stroke="#2A3037"/>
<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 128 128"><image class="film" width="${sheet}" height="${rows * 128}" href="${data('pocketos.png', 'image/png')}"/></svg>
${silk('ST7735', x, y + size + 7, size / 27, { anchor: 'start', color: '#6B747E' })}${silk('128 X 128', x + size, y + size + 7, size / 27, { anchor: 'end', color: '#6B747E' })}`;
}

// ---- The light: it says HELLO in Morse code

const MORSE = { H: '....', E: '.', L: '.-..', O: '---' };
function lightStyle() {
  const beats = [];
  for (const letter of 'HELLO') { for (const sign of MORSE[letter]) beats.push([1, sign === '-' ? 3 : 1], [0, 1]); beats.push([0, 2]); }
  beats.push([0, 6]);
  const total = beats.reduce((sum, [, n]) => sum + n, 0);
  let at = 0;
  const steps = beats.map(([on, n]) => { const step = `${round(at / total * 100)}%{opacity:${on}}`; at += n; return step; });
  return `.light{animation:light ${round(total * 0.17)}s step-end infinite}@keyframes light{${steps.join('')}}`;
}

// ---- Parts

const hole = (x, y, r, inside, square) => (square
  ? `<rect x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}" rx="1" fill="${GOLD}" stroke="${GOLD_EDGE}" stroke-width=".6"/>`
  : `<circle cx="${x}" cy="${y}" r="${r}" fill="${GOLD}" stroke="${GOLD_EDGE}" stroke-width=".6"/>`) + `<circle cx="${x}" cy="${y}" r="${round(r * 0.55)}" fill="${inside}"/>`;

function button(x, y, name, size = 25, print = 7) {
  const legs = [-7, 7].map(d => `<rect x="${x - size / 2 - 3.5}" y="${y + d - 1.8}" width="${size + 7}" height="3.6" fill="${STEEL_EDGE}"/>`).join('');
  const rivets = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => `<circle cx="${x + a * (size / 2 - 3.2)}" cy="${y + b * (size / 2 - 3.2)}" r="1.2" fill="#5D666F"/>`).join('');
  return `${legs}<rect x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}" rx="2.5" fill="${STEEL}" stroke="${STEEL_EDGE}"/>${rivets}<circle cx="${x}" cy="${y}" r="${size * 0.32}" fill="#15181C" stroke="#33393F"/>${silk(name, x, y + size / 2 + 6, print)}`;
}

// ESP32-S3-Zero, the small board that does the work. x is its middle, y its lower edge.
function zero(x, y, pads) {
  const w = 90, h = 116, left = x - w / 2, top = y - h;
  const side = pads.map(p => [left, x + w / 2].map(e => `<circle cx="${e}" cy="${p}" r="3.6" fill="${GOLD}"/><circle cx="${e}" cy="${p}" r="1.6" fill="${MASK_EDGE}"/>`).join('')).join('');
  return `${side}<rect x="${left}" y="${top}" width="${w}" height="${h}" rx="3.5" fill="#15181C" stroke="#2F363D"/>
${pads.map(p => [left, x + w / 2].map((e, i) => `<path d="M${e} ${p - 3.6}a3.6 3.6 0 0 ${i ? 0 : 1} 0 7.2z" fill="${GOLD}"/>`).join('')).join('')}
<path d="M${x - 26} ${top + 16}v-9h6v7h6v-7h6v7h6v-7h6v7h6v-7h6v7h6v-7h4" fill="none" stroke="${GOLD}" stroke-width="1.8"/>
<rect x="${x - 21}" y="${top + 26}" width="42" height="42" rx="1.5" fill="#24292F" stroke="#3B434B"/><circle cx="${x - 16}" cy="${top + 31}" r="1.5" fill="#59636E"/>
${silk('ESP32', x, top + 40, 6.4, { color: '#AAB4BE' })}${silk('S3', x, top + 51, 6.4, { color: '#AAB4BE' })}
${[-33, 33].map(d => `<rect x="${x + d - 5}" y="${y - 25}" width="10" height="8" rx="1" fill="${STEEL}"/><circle cx="${x + d}" cy="${y - 21}" r="2.4" fill="#15181C"/>`).join('')}
<rect x="${x - 17}" y="${y - 23}" width="34" height="31" rx="3" fill="${STEEL}" stroke="${STEEL_EDGE}"/><path d="M${x - 9} ${y - 15}v9M${x + 9} ${y - 15}v9" stroke="${STEEL_EDGE}" stroke-width="2.4" stroke-linecap="round"/>
<rect x="${x + 26}" y="${top + 72}" width="9" height="9" rx="1" fill="#E9EDF0"/><circle cx="${x + 30.5}" cy="${top + 76.5}" r="2.9" fill="#C9D0D6"/>
<g class="light"><circle cx="${x + 30.5}" cy="${top + 76.5}" r="17" fill="url(#glow)"/><circle cx="${x + 30.5}" cy="${top + 76.5}" r="3.4" fill="#FFD9D4"/></g>`;
}

const logo = name => read(`logos/${name}.svg`).toString().match(/<path d="([^"]+)"/)[1];

function label(pin, x, y, width) {
  const { color, ink } = GROUPS[pin.group], height = 24, space = pin.logo ? 23 : 0;
  const outline = pin.group === 'ground' ? ' class="box"' : '';
  return `<rect x="${x}" y="${y - height / 2}" width="${width}" height="${height}" rx="4" fill="${color}"${outline}/>` +
    (pin.logo ? `<path transform="translate(${x + 8} ${y - 7}) scale(${round(14 / 24)})" d="${logo(pin.logo)}" fill="${ink}"/>` : '') +
    `<text x="${x + space + (width - space) / 2}" y="${y + 4.8}" class="name" style="fill:${ink}" text-anchor="middle">${escape(pin.name)}</text>`;
}

function page(width, height, colors, body, shown = width) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${shown}" height="${round(height * shown / width)}" viewBox="0 0 ${width} ${height}" role="img" aria-label="A circuit board. Its screen runs PocketOS, and every pin is something I work with.">
<style>@font-face{font-family:Barlow;font-weight:500;src:url(${data('fonts/barlow-500.woff2', 'font/woff2')})}@font-face{font-family:Barlow;font-weight:600;src:url(${data('fonts/barlow-600.woff2', 'font/woff2')})}
text{font-family:Barlow,'Arial Narrow',Arial,sans-serif;font-weight:500;font-size:14px}.name{font-weight:600;font-size:14.5px}${colors}
${filmStyle()}${lightStyle()}@media(prefers-reduced-motion:reduce){.film,.light{animation:none}}</style>
<defs><radialGradient id="glow"><stop offset="0" stop-color="#FF4B3E" stop-opacity=".95"/><stop offset=".35" stop-color="#FF4B3E" stop-opacity=".5"/><stop offset="1" stop-color="#FF4B3E" stop-opacity="0"/></radialGradient></defs>
${body}
</svg>
`;
}

// ---- The wide picture: pins on both sides

export function wide(mode) {
  const W = 846, H = 484, w = 230, x = (W - w) / 2, y = 6, h = 466, middle = W / 2;
  const first = 58, pitch = 34, tag = 111, wire = 19, rows = LEFT.map((_, i) => first + i * pitch);
  const pads = Array.from({ length: 9 }, (_, i) => y + h - 104 + i * 11.4), zeroLeft = middle - 45, zeroRight = middle + 45;

  let copper = '';
  // The lower pins run to the small board, the display hangs on eight lines in the middle.
  const lower = rows.slice(5), depth = zeroLeft - x;
  lower.forEach((row, i) => {
    const target = pads[[0, 1, 3, 4, 6, 7][i]], lane = depth - 14 - i * 5.5, down = target - (depth - lane);
    for (const side of [1, -1]) {
      const at = d => side > 0 ? x + d : x + w - d;
      copper += `<path d="M${at(11)} ${row}H${at(lane - 5)}L${at(lane)} ${row + 5}V${down}L${at(depth)} ${target}"/>`;
    }
  });
  for (let i = 0; i < 8; i++) { const a = middle - 24.5 + i * 7; copper += `<path d="M${a} ${y + 210}V${y + h - 116}"/>`; }

  const pins = (list, side) => list.map((pin, i) => {
    const row = rows[i], padX = side < 0 ? x + 11 : x + w - 11, near = side < 0 ? x - wire : x + w + wire, { color } = GROUPS[pin.group];
    return hole(padX, row, 6.4, MASK_EDGE, side < 0 && i === 0) + `<path d="M${near} ${row}H${padX}" ${pin.group === 'ground' ? 'class="wire"' : `stroke="${color}"`} stroke-width="2.6" stroke-linecap="round"/>` +
      label(pin, side < 0 ? near - tag : near, row, tag) +
      `<text x="${side < 0 ? near - tag - 9 : near + tag + 9}" y="${row + 4.8}" text-anchor="${side < 0 ? 'end' : 'start'}">${escape(pin.used)}</text>` +
      silk(i < 2 && side < 0 ? pin.name : String(side < 0 ? i + 1 : 22 - i), side < 0 ? padX + 8.8 : padX - 8.8, row - 2.7, 5.4, { anchor: side < 0 ? 'start' : 'end' });
  }).join('\n');

  // What the colours mean, under the pins of each side
  const legend = (groups, side) => {
    const line = y + h - 12, widths = groups.map(name => 15 + wide1(GROUPS[name].label) * 12.5 + 16);
    let at = side < 0 ? x - wire - widths.reduce((a, b) => a + b) + 16 : x + w + wire;
    return groups.map((name, i) => { const from = round(at); at += widths[i]; return `<rect x="${from}" y="${line - 9}" width="10" height="10" rx="2" fill="${GROUPS[name].color}"/><text x="${from + 15}" y="${line}" style="font-size:12.5px">${GROUPS[name].label}</text>`; }).join('');
  };

  return page(W, H, mode === 'dark' ? DARK : LIGHT, `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${MASK}" stroke="${MASK_EDGE}" stroke-width="1.5"/>
<g fill="none" stroke="${TRACE}" stroke-width="1.7" stroke-linejoin="round">${copper}</g>
${[[17, 17], [w - 17, 17], [17, h - 17], [w - 17, h - 17]].map(([a, b]) => `<circle cx="${x + a}" cy="${y + b}" r="9" fill="${GOLD}" stroke="${GOLD_EDGE}" stroke-width=".6"/><circle cx="${x + a}" cy="${y + b}" r="5.4" class="gap"/>`).join('')}
${silk('NODENEXUS', middle, y + 12, 11.5, { weight: 0.15, gap: 0.34 })}
${screen(middle - 74, y + 42, 148)}
${button(middle - 50, y + 246, 'UP')}${button(middle, y + 246, 'SELECT')}${button(middle + 50, y + 246, 'DOWN')}
${silk('POCKETOS', middle, y + 300, 8)}
${zero(middle, y + h, pads)}
${pins(LEFT, -1)}
${pins(RIGHT, 1)}
${legend(['firmware', 'board', 'bus'], -1)}${legend(['ai', 'app'], 1)}`);
}

// ---- The narrow picture for phones: one long board with all pins on its right side

// The ultrasonic sensor of the water tanks and the obstacle robot
function sonar(x, y) {
  const eye = cx => `<circle cx="${cx}" cy="${y + 23}" r="17.5" fill="${STEEL}" stroke="${STEEL_EDGE}"/><circle cx="${cx}" cy="${y + 23}" r="13" fill="#2A3037"/><circle cx="${cx}" cy="${y + 23}" r="13" fill="url(#mesh)"/><circle cx="${cx}" cy="${y + 23}" r="4" fill="#4A535C"/>`;
  return `<rect x="${x}" y="${y}" width="104" height="46" rx="3" fill="#1D5796" stroke="#143F6E"/>${eye(x + 21)}${eye(x + 83)}<rect x="${x + 44}" y="${y + 6}" width="16" height="7" rx="3.5" fill="${STEEL}"/>${silk('HC', x + 52, y + 19, 5.2)}${silk('SR04', x + 52, y + 27, 5.2)}${[0, 1, 2, 3].map(i => `<rect x="${x + 42.5 + i * 5.6}" y="${y + 39}" width="2.4" height="11" fill="${GOLD}"/>`).join('')}`;
}
// The relay that switches pumps, fans and lamps
const relay = (x, y) => `<rect x="${x}" y="${y}" width="50" height="44" rx="2" fill="#1D5FB4" stroke="#14447F"/>${silk('SONGLE', x + 25, y + 7, 5.2)}${silk('SRD-05VDC', x + 25, y + 19, 4.6)}${silk('10A 250VAC', x + 25, y + 29, 4.3)}
<rect x="${x}" y="${y + 48}" width="50" height="17" rx="1.5" fill="#23754B" stroke="#165335"/>${[9, 25, 41].map(d => `<circle cx="${x + d}" cy="${y + 56.5}" r="5" fill="${STEEL}" stroke="${STEEL_EDGE}"/><path d="M${x + d - 3} ${y + 58.5}l6 -4" stroke="#5D666F" stroke-width="1.6"/>`).join('')}`;
// The temperature sensor of the greenhouse and the room logger
const dht = (x, y) => `${[0, 1, 2, 3].map(i => `<rect x="${x + 7 + i * 7}" y="${y + 56}" width="2.4" height="12" fill="${STEEL_EDGE}"/>`).join('')}<rect x="${x}" y="${y}" width="37" height="58" rx="3" fill="#EDF0F2" stroke="#B4BDC5"/>${[0, 1, 2, 3, 4].map(r => [0, 1, 2].map(c => `<rect x="${x + 5 + c * 9.6}" y="${y + 12 + r * 8.6}" width="7.6" height="4.6" rx="1" fill="#A5AFB8"/>`).join('')).join('')}`;
// The card reader of the attendance system and the door lock, with its antenna
const reader = (x, y) => `<rect x="${x}" y="${y}" width="104" height="68" rx="3" fill="#1D5796" stroke="#143F6E"/>${[0, 1, 2, 3].map(i => `<rect x="${x + 28 + i * 3.2}" y="${y + 6 + i * 3.2}" width="${70 - i * 6.4}" height="${56 - i * 6.4}" rx="${8 - i * 1.6}" fill="none" stroke="#6FA3D6" stroke-width="1.3"/>`).join('')}${silk('RFID', x + 63, y + 26, 6)}${silk('RC522', x + 63, y + 36, 6)}<rect x="${x + 13}" y="${y + 27}" width="13" height="13" rx="1" fill="#15181C"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<circle cx="${x + 6}" cy="${y + 7.5 + i * 7.6}" r="2.5" fill="${GOLD}"/><circle cx="${x + 6}" cy="${y + 7.5 + i * 7.6}" r="1.1" fill="${MASK_EDGE}"/>`).join('')}`;

// Free holes for trying things out. A resistor, a wire, a light and a second wire are already in line.
function field(x, y, rows) {
  const at = (column, row) => [round(x + (column + 0.5) * 11.4), round(y + (row + 0.5) * 11.4)];
  const wire = ([a, b], [c, d], [e, f], color) => `<path d="M${a} ${b}Q${round((a + c) / 2 + e)} ${round((b + d) / 2 + f)} ${c} ${d}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round"/>`;
  const [rx, ry] = at(2, 4), [lx, ly] = at(6, 4);
  return `<pattern id="holes" x="${x}" y="${y}" width="11.4" height="11.4" patternUnits="userSpaceOnUse"><circle cx="5.7" cy="5.7" r="3.5" fill="${GOLD}"/><circle cx="5.7" cy="5.7" r="1.7" fill="${MASK_EDGE}"/></pattern><rect x="${x}" y="${y}" width="${round(9 * 11.4)}" height="${round(rows * 11.4)}" fill="url(#holes)"/>
<path d="M${rx} ${ry - 22.8}V${ry + 22.8}" stroke="${STEEL}" stroke-width="2"/><rect x="${rx - 5}" y="${ry - 14}" width="10" height="28" rx="4" fill="#D9BE8C"/>${['#C93C37', '#C93C37', '#7A4A21', '#C99A2E'].map((c, i) => `<rect x="${rx - 5}" y="${round(ry - 9.5 + i * 5.4)}" width="10" height="2.6" fill="${c}"/>`).join('')}
<circle cx="${lx}" cy="${ly}" r="12" fill="#2F8F4E"/><circle cx="${lx}" cy="${ly}" r="8.6" fill="#57C27A"/><path d="M${lx - 5} ${ly - 3.4}a6 6 0 0 1 5 -3.2" fill="none" stroke="#D8F3E0" stroke-width="1.8" stroke-linecap="round"/>
${wire(at(2, 6), at(5, 5), [0, 20], '#E5BC3F')}${wire(at(7, 5), at(7, 13), [18, 0], '#C93C37')}`;
}

function lines(text, size, room) {
  const out = [''];
  for (const word of text.split(/ (?![^(]*\))/)) {                     // brackets stay together
    const longer = out.at(-1) ? `${out.at(-1)} ${word}` : word;
    if (out.at(-1) && wide1(longer) * size > room) out.push(word); else out[out.length - 1] = longer;
  }
  return out;
}

export function narrow() {
  // Drawn 340 wide and shown 400 wide, because GitHub leaves only 310 to 350 pixels for a picture on a phone.
  const W = 340, x = 2, y = 2, w = 114, wire = 10, tag = 100, first = 48, pitch = 33, size = 12.5;
  const all = [...LEFT, ...RIGHT], h = first + (all.length - 1) * pitch + 46, H = y + h + 8;
  const padX = x + w - 9, near = x + w + wire, room = W - near - tag - 7;

  const pins = all.map((pin, i) => {
    const row = first + i * pitch, { color } = GROUPS[pin.group], text = lines(pin.used, size, room);
    return hole(padX, row, 6, MASK_EDGE, i === 0) + `<path d="M${near} ${row}H${padX}" ${pin.group === 'ground' ? 'class="wire"' : `stroke="${color}"`} stroke-width="2.6" stroke-linecap="round"/>` + label(pin, near, row, tag) +
      text.map((line, n) => `<text x="${near + tag + 7}" y="${round(row + 4.3 + (n - (text.length - 1) / 2) * 13.6)}">${escape(line)}</text>`).join('') +
      silk(['+', '-'][i] ?? String(i + 1), padX - 8.4, row - 2.6, 5.2, { anchor: 'end' });
  }).join('\n');

  // The parts have their own measure: 110 wide around the middle. The whole group is then made a bit smaller.
  const k = 0.82, middle = x + 45.5, bottom = h / k, pads = Array.from({ length: 9 }, (_, i) => bottom - 104 + i * 11.4), top = 494, rows = Math.floor((bottom - 116 - 30 - top) / 11.4);
  let copper = '', lanes = '';
  for (let i = 0; i < 8; i++) lanes += `<path d="M${-24.5 + i * 7} 150V${bottom - 116}"/>`;
  [18, 19, 20, 21].forEach((n, i) => {                                 // the four lowest pins run to the small board
    const row = first + n * pitch, target = round(y + pads[[0, 2, 4, 6][i]] * k), edge = round(middle + 45 * k), lane = edge + 5 + i * 3.6, turn = target - (lane - edge);
    copper += turn > row + 4 ? `<path d="M${padX} ${row}H${lane + 4}L${lane} ${row + 4}V${turn}L${edge} ${target}"/>` : `<path d="M${padX} ${row}H${lane}L${edge} ${target}"/>`;
  });

  return page(W, H, `text{font-size:${size}px}.name{font-size:13.5px}${LIGHT}@media(prefers-color-scheme:dark){${DARK}}`, `<defs><pattern id="mesh" width="3" height="3" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".8" fill="#77818B"/></pattern></defs>
<rect width="${W}" height="${H}" rx="10" class="gap"/>
<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${MASK}" stroke="${MASK_EDGE}" stroke-width="1.5"/>
<g fill="none" stroke="${TRACE}" stroke-width="1.6" stroke-linejoin="round">${copper}</g>
${[[12, 12], [w - 12, 12], [w - 12, h - 12]].map(([a, b]) => `<circle cx="${x + a}" cy="${y + b}" r="6.6" fill="${GOLD}" stroke="${GOLD_EDGE}" stroke-width=".6"/><circle cx="${x + a}" cy="${y + b}" r="4" class="gap"/>`).join('')}
${silk('NODENEXUS', x + w / 2, y + 8.4, 7.2, { weight: 0.15, gap: 0.3 })}
<g transform="translate(${middle} ${y}) scale(${k})"><g fill="none" stroke="${TRACE}" stroke-width="2">${lanes}</g>
${screen(-45, 42, 90)}
${button(-36, 188, 'UP', 20, 6)}${button(0, 188, 'SELECT', 20, 6)}${button(36, 188, 'DOWN', 20, 6)}
${sonar(-52, 230)}${relay(-52, 304)}${dht(14, 304)}${reader(-52, 398)}
${field(-51.3, top, rows)}${silk('PROTOTYPING AREA', 0, top + rows * 11.4 + 7, 6)}
${zero(0, bottom, pads)}</g>
${pins}`, 400);
}
