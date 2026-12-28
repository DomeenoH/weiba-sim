import { mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('../', import.meta.url));
for (const name of ['shots', 'checks']) {
  mkdirSync(new URL('../' + name + '/', import.meta.url), { recursive: true });
}
for (const test of ['avatar-color', 'year', 'high-frequency', 'hold', 'hold-actions', 'focus', 'rotate-web', 'fullscreen']) {
  console.log('Running', test);
  execFileSync(process.execPath, ['tests/' + test + '.mjs'], { cwd, stdio: 'inherit' });
}
