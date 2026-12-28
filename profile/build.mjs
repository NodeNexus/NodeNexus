// build.mjs <folder>: draws all pictures of the profile. .github/workflows/snake.yml runs it every day.
//
//   GITHUB_TOKEN=... node profile/build.mjs dist

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { narrow, wide } from './board.mjs';
import { log, monitor, news } from './monitor.mjs';

const folder = process.argv[2] ?? 'dist', env = process.env, now = new Date();
const entries = log(await news(env.GITHUB_REPOSITORY_OWNER ?? 'NodeNexus', env.GITHUB_TOKEN), {
  boot: env.GITHUB_RUN_NUMBER ?? 1, timer: (env.GITHUB_EVENT_NAME ?? 'schedule') === 'schedule', now,
});
console.log(entries.join('\n'));

mkdirSync(folder, { recursive: true });
for (const [name, picture] of Object.entries({
  'board-dark': wide('dark'), 'board-light': wide('light'), 'board-small': narrow(),
  'monitor-dark': monitor(entries, 'dark', now), 'monitor-light': monitor(entries, 'light', now), 'monitor-small': monitor(entries, 'small', now),
})) {
  writeFileSync(join(folder, `${name}.svg`), picture);
  console.log(`${name}.svg`, Math.round(picture.length / 1024), 'KB');
}
