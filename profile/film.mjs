// film.mjs <folder>: films PocketOS for the screen of the board, as pocketos.png and pocketos.json.
//
// <folder> is "simulator" in a copy of https://github.com/NodeNexus/POCKETOS. Its build.mjs has to run first.
//
//   node profile/film.mjs ../POCKETOS/simulator
//
// This is the real firmware. Only the Wi-Fi, the phone and the weather around it are made up, and the clock always
// starts at the same time, so the same firmware always gives the same film.

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { deflateSync } from 'node:zlib';

const simulator = pathToFileURL(resolve(process.argv[2] ?? '../POCKETOS/simulator') + '/');
const { Device, SCREEN } = await import(new URL('device.js', simulator));
const { HOME, down, find, open, readPassword, select, start, waitFor } = await import(new URL('test/helpers.mjs', simulator));
const { CYAN, GREEN, RED, look } = await import(new URL('test/players.mjs', simulator));

const json = value => ({ status: 200, body: JSON.stringify(value) });
const world = {
  networks: [HOME], seed: 5, latency: 250, time: Date.UTC(2026, 11, 28, 9, 30),        // 15:00 in Nagpur
  answer: url => url.includes('geocoding-api') ? json({ results: [{ name: 'Nagpur', latitude: 21.1463, longitude: 79.0849 }] }) : json({
    utc_offset_seconds: 19800, current: { temperature_2m: 25, relative_humidity_2m: 48, weather_code: 2, wind_speed_10m: 9, is_day: 1 },
    daily: { time: ['2026-12-28', '2026-12-29', '2026-12-30'], weather_code: [2, 0, 61], temperature_2m_max: [28, 28, 26], temperature_2m_min: [13, 12, 15] },
  }),
};

// Not in the film: a phone tells the board its Wi-Fi and the city.
const before = await start(world);
open(before, 'Weather'); select(before); down(before);
if (!before.joinHotspot(readPassword(before))) throw new Error('The phone could not join the Wi-Fi of the board');
before.run(300);
before.request('POST', '/api/save', new URLSearchParams({ ssid: HOME.name, password: HOME.password, place: 'Nagpur', monitor: '' }).toString());
waitFor(before, 'Some clouds', 12); before.run(2500);

// ---- The camera looks at the screen every 40 milliseconds

const STEP = 40, shots = [];
const device = await Device.create(await WebAssembly.compile(readFileSync(new URL('pocketos.wasm', simulator))), { ...world, flash: before.flash() });
let scene = 'boot', filming = true;

function roll(ms) {
  for (let t = 0; t < ms; t += STEP) {
    device.run(STEP);
    if (!filming) continue;
    const picture = Buffer.from(device.screen().buffer), last = shots.at(-1);
    if (!device.backlight) picture.fill(0);
    if (last?.picture.equals(picture)) last.ms += STEP; else shots.push({ picture, scene, ms: STEP });
  }
}
const tap = (button, ms = 80) => { device.down(button); roll(ms); device.up(button); roll(80); };
const go = steps => { for (let i = 0; i < Math.abs(steps); i++) { tap(steps > 0 ? 'down' : 'up', 60); roll(60); } roll(300); };
const leave = () => { filming = false; device.down('select'); roll(900); device.up('select'); roll(200); filming = true; };

// ---- What happens: start, weather, the cat, and a game of Snake

roll(2300);
scene = 'home';    tap('down'); roll(350);
scene = 'weather'; tap('select'); roll(2300); leave();
scene = 'home2';   roll(400); go(5);
scene = 'pet';     tap('select'); roll(3800); leave();
scene = 'home3';   roll(300); go(-6);
scene = 'games';   tap('select'); roll(700);
for (let i = 0; i < 8 && !find(device, 'SELECT: play'); i++) {
  const at = find(device, 'Snake'), picture = look(device);
  const chosen = at && picture[(at.top + 3) * SCREEN + 7] !== picture[(at.top + 3) * SCREEN];
  tap(chosen ? 'select' : 'down'); roll(chosen ? 700 : 150);
}
scene = 'snake';   tap('select');

const COLUMNS = 21, ROWS = 19, SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function readBoard() {
  const picture = look(device), body = [];
  let head = null, apple = null;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLUMNS; x++) {
    const color = picture[(13 + y * 6 + 2) * SCREEN + 1 + x * 6 + 2];
    body.push(color === CYAN || color === GREEN);
    if (color === CYAN) head = { x, y };
    if (color === RED) apple = { x, y };
  }
  return { body, head, apple };
}

// The first step of the shortest way to the apple
function plan({ body, head, apple }, heading) {
  const free = (x, y) => x >= 0 && y >= 0 && x < COLUMNS && y < ROWS && !body[y * COLUMNS + x];
  const queue = SIDES.filter(([x, y]) => (x !== -heading[0] || y !== -heading[1]) && free(head.x + x, head.y + y)).map(first => ({ x: head.x + first[0], y: head.y + first[1], first }));
  const seen = new Set([head.y * COLUMNS + head.x]), anywhere = queue[0]?.first ?? heading;
  for (const at of queue) {
    if (at.x === apple?.x && at.y === apple?.y) return at.first;
    for (const [dx, dy] of SIDES) {
      const x = at.x + dx, y = at.y + dy, place = y * COLUMNS + x;
      if (free(x, y) && !seen.has(place)) { seen.add(place); queue.push({ x, y, first: at.first }); }
    }
  }
  return anywhere;
}

let heading = [1, 0], last = readBoard().head;
for (const end = device.now + 7000; device.now < end; roll(STEP)) {
  const board = readBoard();
  if (!board.head || !last || (board.head.x === last.x && board.head.y === last.y)) continue;
  heading = [board.head.x - last.x, board.head.y - last.y]; last = board.head;
  const [x, y] = plan(board, heading);
  if (x === heading[0] && y === heading[1]) continue;
  const button = x + y > 0 ? 'down' : 'up';                              // the two buttons steer, see SnakeApp.cpp
  device.down(button); roll(40); device.up(button);
}

// ---- All pictures side by side in one PNG with a palette

const PER = 10, SHARP = 2;                                               // every dot is 2 wide, or browsers blur it
const width = PER * SCREEN * SHARP, height = Math.ceil(shots.length / PER) * SCREEN * SHARP;
const colors = new Map(), rows = Buffer.alloc((width + 1) * height);
for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
  const column = Math.floor(x / SHARP), row = Math.floor(y / SHARP), shot = shots[Math.floor(row / SCREEN) * PER + Math.floor(column / SCREEN)];
  const at = ((row % SCREEN) * SCREEN + column % SCREEN) * 4, color = shot ? shot.picture.readUIntBE(at, 3) : 0;
  if (!colors.has(color)) colors.set(color, colors.size);
  rows[y * (width + 1) + 1 + x] = colors.get(color);
}
if (colors.size > 256) throw new Error(`${colors.size} colours are too many for a palette`);

const table = new Int32Array(256).map((_, n) => { for (let bit = 0; bit < 8; bit++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n; });
const number = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n >>> 0); return b; };
const part = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]); return Buffer.concat([number(data.length), body, number(~body.reduce((c, v) => table[(c ^ v) & 255] ^ (c >>> 8), -1))]); };
const palette = Buffer.concat([...colors.keys()].map(color => number(color).subarray(1)));
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', Buffer.concat([number(width), number(height), Buffer.from([8, 3, 0, 0, 0])])),
  part('PLTE', palette), part('IDAT', deflateSync(rows, { level: 9 })), part('IEND', Buffer.alloc(0)),
]);

writeFileSync(new URL('pocketos.png', import.meta.url), png);
writeFileSync(new URL('pocketos.json', import.meta.url), JSON.stringify({ per: PER, shots: shots.map(({ ms, scene }) => [ms, scene]) }));
console.log(`${shots.length} pictures, ${shots.reduce((sum, { ms }) => sum + ms, 0) / 1000} seconds, ${Math.round(png.length / 1024)} KB`);
