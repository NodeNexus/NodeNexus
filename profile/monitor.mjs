// monitor.mjs: draws a serial monitor with the news of the day from GitHub.
// The first and the last lines are what the deep sleep example of the ESP32 prints.

import { readFileSync } from 'node:fs';

const data = name => `data:font/woff2;base64,${readFileSync(new URL(name, import.meta.url)).toString('base64')}`;
const escape = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const JOIN = '\u00a0';                                    // a space at which no line breaks
const day = (date, year) => new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(year && { year: 'numeric' }), timeZone: 'Asia/Kolkata' }).replaceAll(' ', JOIN);

const QUERY = `query($login: String!, $merged: String!, $open: String!) {
  user(login: $login) {
    repositories(first: 100, privacy: PUBLIC, ownerAffiliations: OWNER, isFork: false, orderBy: { field: PUSHED_AT, direction: DESC }) {
      totalCount
      nodes { name primaryLanguage { name } defaultBranchRef { target { ... on Commit { committedDate messageHeadline } } } }
    }
  }
  merged: search(query: $merged, type: ISSUE, first: 20) { nodes { ... on PullRequest { number title mergedAt repository { name } } } }
  open: search(query: $open, type: ISSUE, first: 10) { nodes { ... on PullRequest { number repository { name } } } }
}`;

export async function news(login, token) {
  const elsewhere = `author:${login} is:pr is:public -user:${login}`;
  const answer = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': login },
    body: JSON.stringify({ query: QUERY, variables: { login, merged: `${elsewhere} is:merged`, open: `${elsewhere} is:open` } }),
  });
  const { data: found, errors } = await answer.json();
  if (errors || !found?.user) throw new Error(`GitHub did not answer: ${JSON.stringify(errors ?? answer.status)}`);

  const { totalCount, nodes } = found.user.repositories, count = {};
  for (const { primaryLanguage } of nodes) if (primaryLanguage) count[primaryLanguage.name] = (count[primaryLanguage.name] ?? 0) + 1;
  const languages = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, n]) => name + JOIN + n).join(', ');

  const [last] = nodes.filter(r => r.name !== login && r.defaultBranchRef).map(r => ({ name: r.name, ...r.defaultBranchRef.target })).sort((a, b) => b.committedDate.localeCompare(a.committedDate));
  const [merged] = found.merged.nodes.sort((a, b) => b.mergedAt.localeCompare(a.mergedAt));
  const title = text => `"${text.replace(/ \(#\d+\)$/, '')}"`;
  return [
    `${totalCount} public repositories: ${languages}`,
    last && `Last commit ${day(last.committedDate)}: ${last.name}, ${title(last.messageHeadline)}`,
    merged && `Merged ${day(merged.mergedAt)}: ${merged.repository.name}${JOIN}#${merged.number}, ${title(merged.title)}`,
    found.open.nodes.length && `In review: ${found.open.nodes.map(p => `${p.repository.name}${JOIN}#${p.number}`).join(', ')}`,
  ].filter(Boolean);
}

export function log(lines, { boot = 1, timer = true, now = new Date() } = {}) {
  return [`Boot number: ${boot}, ${day(now, true)}`, `Wakeup caused by ${timer ? 'timer' : 'external signal using RTC_IO'}`, ...lines, 'Going to sleep now'];
}

const LIGHT = '.panel{fill:#FFF;stroke:#C9D2D2}.bar{fill:#ECF1F1}.rule{stroke:#C9D2D2}.box{fill:#FFF;stroke:#C9D2D2}.on{fill:#008184}.tab{fill:#374146}.dim{fill:#5F6D74}.out{fill:#374146}.time{fill:#68777E}';
const DARK  = '.panel{fill:#1F272A;stroke:#434F54}.bar{fill:#171E21}.rule{stroke:#434F54}.box{fill:#171E21;stroke:#434F54}.on{fill:#0CA1A6}.tab{fill:#DAE3E3}.dim{fill:#95A5A6}.out{fill:#DAE3E3}.time{fill:#8D9C9D}';

function wrap(text, letters) {
  const out = [''];
  for (const word of text.split(' ')) { const longer = out.at(-1) ? `${out.at(-1)} ${word}` : word; if (out.at(-1) && longer.length > letters) out.push(word); else out[out.length - 1] = longer; }
  return out.map(row => row.replaceAll(JOIN, ' '));
}

// mode: 'dark', 'light', or 'small' for phones. The small one follows the phone by itself, leaves out the times,
// and is drawn 340 wide but shown 400 wide.
export function monitor(entries, mode, now = new Date()) {
  const small = mode === 'small', W = small ? 340 : 846, shown = small ? 400 : W, size = small ? 12 : 12.4, letter = size * 0.6, step = small ? 17 : 20, pad = small ? 10 : 14, top = 66;
  const stamp = ms => small ? '' : `${new Date(now.getTime() + ms).toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata' })}.${String((now.getTime() + ms) % 1000).padStart(3, '0')} -> `;
  const delays = entries.map((_, i) => i < 2 ? 60 + i * 3 : i === entries.length - 1 ? 400 * (i - 1) + 260 : 400 * (i - 1) + (i * 37) % 90);      // when a line arrives

  let line = 0;
  const body = entries.map((text, i) => {
    const time = stamp(delays[i]), hang = small ? 2 : 0, rows = wrap(text, Math.floor((W - 2 * pad) / letter) - time.length - hang);
    return `<g class="line" style="animation-delay:${delays[i]}ms">${rows.map((row, n) => { const y = top + 19 + step * line++; return (n || !time ? '' : `<text x="${pad}" y="${y}" class="mono time" xml:space="preserve">${escape(time)}</text>`) + `<text x="${(pad + (time.length + (n && hang)) * letter).toFixed(1)}" y="${y}" class="mono out">${escape(row)}</text>`; }).join('')}</g>`;
  }).join('\n');
  const H = top + step * line + 14, arrow = (x, y) => `<path d="M${x} ${y}l3.5 3.5l3.5 -3.5" fill="none" class="arrow"/>`;
  const speed = W - pad - 92, ending = speed - 88;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${shown}" height="${Math.round(H * shown / W)}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escape(entries.join('. ').replaceAll(JOIN, ' ')).replace(/"/g, '&quot;')}">
<style>@font-face{font-family:Barlow;font-weight:500;src:url(${data('fonts/barlow-500.woff2')})}@font-face{font-family:Mono;src:url(${data('fonts/jetbrains-mono.woff2')})}
text{font:500 13px Barlow,'Arial Narrow',Arial,sans-serif}.mono{font:${size}px Mono,Consolas,Menlo,monospace}.arrow{stroke:#7F8C8D;stroke-width:1.4}
${mode === 'dark' ? DARK : LIGHT}${small ? `@media(prefers-color-scheme:dark){${DARK}}` : ''}
.line{animation:line 1ms both}@keyframes line{from{opacity:0}to{opacity:1}}@media(prefers-reduced-motion:reduce){.line{animation:none}}</style>
<clipPath id="shape"><rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="6"/></clipPath>
<g clip-path="url(#shape)"><rect class="panel" stroke="none" width="${W}" height="${H}" style="stroke:none"/><rect class="bar" width="${W}" height="30"/></g>
<text x="${pad}" y="19.5" class="dim">Output</text><text x="${pad + 56}" y="19.5" class="tab">Serial Monitor</text><path class="rule" d="M0 30H${W}"/><rect class="on" x="${pad + 50}" y="28" width="88" height="2.4"/>
<rect class="box" x="${pad}" y="37" width="${(small ? speed : ending) - pad - 8}" height="22" rx="2"/><text x="${pad + 8}" y="52.5" class="dim">${small ? "Message to 'NodeNexus' on 'COM3'" : "Message (Enter to send message to 'NodeNexus' on 'COM3')"}</text>
${small ? '' : `<rect class="box" x="${ending}" y="37" width="80" height="22" rx="2"/><text x="${ending + 8}" y="52.5" class="dim">New Line</text>${arrow(ending + 65, 46.5)}`}
<rect class="box" x="${speed}" y="37" width="92" height="22" rx="2"/><text x="${speed + 8}" y="52.5" class="dim">115200 baud</text>${arrow(speed + 77, 46.5)}
${body}
<rect class="panel" x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="6" style="fill:none"/>
</svg>
`;
}
